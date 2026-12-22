import { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair } from 'lucide-react';
import { ALL_WATER_BODIES } from '../data/waterBodies';
import MapSidebar from '../components/MapSidebar';
import { IMPORT_COLOR, pointToLake } from '../utils/locationImport';
import useLakeFilter, { ALL_CITIES, cityOfLake } from '../hooks/useLakeFilter';
import useLocationImport from '../hooks/useLocationImport';

const INDIA_CENTER = [20.5937, 78.9629];
const INDIA_ZOOM = 5;

const IMAGERY_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const LABELS_URL =
  'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';

/* ---------- Blinking "Click me" highlight on the water bodies ---------- */

// below this zoom the lakes of one city overlap, so only one label per city is shown
const LABEL_ZOOM = 11;

const MARKER_CSS = `
.pv-marker { position: relative; width: 18px; height: 18px; cursor: pointer; }
.pv-dot, .pv-ring { position: absolute; inset: 0; border-radius: 9999px; box-sizing: border-box; }
.pv-dot { border: 2px solid #fff; box-shadow: 0 0 10px rgba(0,0,0,.5); }
.pv-ring { border: 3px solid #22d3ee; animation: pv-ping 1.4s ease-out infinite; pointer-events: none; }
.pv-label {
  position: absolute; left: 50%; top: 27px; transform: translateX(-50%);
  white-space: nowrap; padding: 4px 10px; border-radius: 9999px;
  background: #22d3ee; color: #04121c; font: 700 11px/1.2 Inter, sans-serif;
  box-shadow: 0 0 14px rgba(34,211,238,.8); animation: pv-blink 1.2s ease-in-out infinite;
}
.pv-label::before {
  content: ''; position: absolute; left: 50%; bottom: 100%; margin-left: -5px;
  border: 5px solid transparent; border-bottom-color: #22d3ee;
}
.pv-far .pv-marker:not(.pv-lead) .pv-label { display: none; }
/* zoomed out: Mumbai sits next to Pune, so its label moves to the left */
.pv-far .pv-side .pv-label { left: auto; right: 27px; top: -1px; transform: none; }
.pv-far .pv-side .pv-label::before {
  left: 100%; bottom: auto; top: 50%; margin: -5px 0 0;
  border-color: transparent; border-left-color: #22d3ee;
}
@keyframes pv-ping { from { transform: scale(1); opacity: 1; } to { transform: scale(2.8); opacity: 0; } }
@keyframes pv-blink { 0%, 100% { opacity: 1; } 50% { opacity: .3; } }
@media (prefers-reduced-motion: reduce) { .pv-ring, .pv-label { animation: none; } }
`;

/* ---------- Tile pre-warming (the main fix for choppy zoom) ---------- */

const warmed = new Set();

function lngLatToTile(lat, lng, z) {
  const n = 2 ** z;
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
  return { x, y };
}

function loadImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = img.onerror = () => resolve();
    img.src = url;
  });
}

// Downloads the tiles around the target (at the final zoom and a few levels
// above it) into the browser cache, so the fly animation never waits on network.
function preloadTilesFor(lake) {
  const jobs = [];
  const levels = [];
  for (let z = lake.zoom; z >= Math.max(5, lake.zoom - 10); z--) {
    levels.push({ z, r: z === lake.zoom ? 2 : 1 });
  }

  levels.forEach(({ z, r }) => {
    if (z < 1) return;
    const { x, y } = lngLatToTile(lake.lat, lake.lng, z);
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        [IMAGERY_URL, LABELS_URL].forEach((tpl) => {
          const url = tpl
            .replace('{z}', z)
            .replace('{x}', x + dx)
            .replace('{y}', y + dy);
          if (warmed.has(url)) return;
          warmed.add(url);
          jobs.push(loadImage(url));
        });
      }
    }
  });

  return Promise.all(jobs);
}

/* ---------- Staged camera travel (replaces flyTo) ---------- */

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Resolve when the map finishes its next move (or after a timeout)
function waitMoveEnd(map, timeout = 1600) {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      map.off('moveend', finish);
      resolve();
    };
    map.once('moveend', finish);
    setTimeout(finish, timeout);
  });
}

// Resolve when the tile layer has finished loading (or after a short timeout)
function waitTiles(layer, timeout = 500) {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      layer.off('load', finish);
      resolve();
    };
    layer.once('load', finish);
    setTimeout(finish, timeout);
  });
}

async function setViewStep(map, layer, center, zoom, alive) {
  if (!alive()) return;
  const sameZoom = map.getZoom() === zoom;
  const sameCenter = map.getCenter().distanceTo(center) < 1;
  if (sameZoom && sameCenter) return;
  const moved = waitMoveEnd(map);
  map.setView(center, zoom, { animate: true });
  await moved;
  await waitTiles(layer);
}

// One continuous fly animation (fast). Tiles were preloaded beforehand, and the
// markers are HTML icons, so nothing gets stretched during the flight.
async function travelTo(map, layer, centerArr, zoom, alive) {
  if (!alive()) return;
  const target = L.latLng(centerArr);
  const moved = waitMoveEnd(map, 3500);
  map.flyTo(target, zoom, { duration: 1.6, easeLinearity: 0.25 });
  await moved;
}

export default function MapView({
  initialSelected = null,
  initialPoint = null,
  onBack,
  onOpenDetail,
  locationImport,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const flightIdRef = useRef(0);
  const imageryRef = useRef(null);
  const importLayerRef = useRef(null);
  const onOpenDetailRef = useRef(onOpenDetail);
  onOpenDetailRef.current = onOpenDetail;
  const [selected, setSelected] = useState(initialSelected);
  const { setCity, filterProps } = useLakeFilter(initialSelected);

  // Imported points live in App (so they survive page switches); fall back to a local copy
  const ownImport = useLocationImport();
  const imp = locationImport || ownImport;
  const importedPoints = imp.points;

  // Preload tiles (short wait), then run the staged zoom.
  const flyToLake = useCallback(async (lake, delay = 0) => {
    const myFlight = ++flightIdRef.current;
    await Promise.race([preloadTilesFor(lake), wait(500)]);
    if (delay) await wait(delay);

    const map = mapInstanceRef.current;
    const layer = imageryRef.current;
    const alive = () =>
      mapInstanceRef.current === map && flightIdRef.current === myFlight;
    if (!map || !layer || !alive()) return;

    await travelTo(map, layer, [lake.lat, lake.lng], lake.zoom, alive);
  }, []);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: INDIA_CENTER,
      zoom: INDIA_ZOOM,
      zoomControl: true,
    });

    // Tiles keep refreshing while flying (default behaviour) so the view
    // never shows stretched, low-resolution imagery.
    const tileOptions = {
      maxZoom: 18,
      keepBuffer: 4,
    };

    imageryRef.current = L.tileLayer(IMAGERY_URL, {
      ...tileOptions,
      attribution: 'Tiles &copy; Esri',
    }).addTo(map);

    L.tileLayer(LABELS_URL, tileOptions).addTo(map);

    const showLabels = () =>
      map.getContainer().classList.toggle('pv-far', map.getZoom() < LABEL_ZOOM);
    map.on('zoomend', showLabels);
    showLabels();

    const labelledCities = new Set();

    ALL_WATER_BODIES.forEach((lake) => {
      const lead = !labelledCities.has(lake.city);
      labelledCities.add(lake.city);
      const classes = [
        'pv-marker',
        lead ? 'pv-lead' : '',
        cityOfLake(lake) === 'Mumbai' ? 'pv-side' : '',
      ].join(' ');

      // HTML dot marker: keeps a constant pixel size while the map zooms.
      // (SVG circleMarkers get scaled with the zoom animation and flood the screen.)
      const marker = L.marker([lake.lat, lake.lng], {
        icon: L.divIcon({
          className: '',
          iconSize: [18, 18],
          iconAnchor: [9, 9],
          tooltipAnchor: [0, -10],
          html: `<div class="${classes}"><span class="pv-ring"></span><div class="pv-dot" style="background:${lake.color}"></div><span class="pv-label">Click here</span></div>`,
        }),
        riseOnHover: true,
        zIndexOffset: lead ? 1000 : 0,
      }).addTo(map);

      marker.bindTooltip(lake.name, { direction: 'top' });

      marker.on('mouseover', () => preloadTilesFor(lake));
      marker.on('click', () => {
        // Clicking a water-body marker opens its 2D analysis page
        if (onOpenDetailRef.current) {
          onOpenDetailRef.current(lake);
          return;
        }
        setSelected(lake);
        setCity((c) => (c === ALL_CITIES ? c : cityOfLake(lake) || c));
        flyToLake(lake);
      });
    });

    importLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    // Auto zoom-in animation when opened from the dropdowns
    if (initialSelected) {
      flyToLake(initialSelected, 300);
    }

    return () => {
      flightIdRef.current++; // cancel any pending flight
      map.remove();
      mapInstanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSelected]);

  // Draw imported points on the map
  useEffect(() => {
    const layer = importLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    importedPoints.forEach((pt) => {
      const marker = L.marker([pt.lat, pt.lng], {
        icon: L.divIcon({
          className: '',
          iconSize: [16, 16],
          iconAnchor: [8, 8],
          tooltipAnchor: [0, -9],
          html: `<div style="width:16px;height:16px;border-radius:9999px;background:${IMPORT_COLOR};border:2px solid #fff;box-sizing:border-box;box-shadow:0 0 8px rgba(0,0,0,.45)"></div>`,
        }),
      });
      // DOM nodes (not HTML strings) so file contents can never inject markup
      const tip = document.createElement('div');
      tip.textContent = pt.name;
      marker.bindTooltip(tip, { direction: 'top' });
      const pop = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = pt.name;
      const coords = document.createElement('div');
      coords.textContent = `${pt.lat.toFixed(5)}° N, ${pt.lng.toFixed(5)}° E`;
      pop.append(title, coords);
      marker.bindPopup(pop);
      marker.on('click', () => {
        // like a water body: open its 2D analysis page
        if (onOpenDetailRef.current) {
          onOpenDetailRef.current(pointToLake(pt));
          return;
        }
        setSelected(null);
        flyToPoint(pt);
      });
      marker.addTo(layer);
    });
  }, [importedPoints]); // eslint-disable-line react-hooks/exhaustive-deps

  const flyToPoint = (pt) => {
    const map = mapInstanceRef.current;
    const layer = imageryRef.current;
    if (!map || !layer) return;
    const myFlight = ++flightIdRef.current;
    const alive = () => mapInstanceRef.current === map && flightIdRef.current === myFlight;
    travelTo(map, layer, [pt.lat, pt.lng], pt.zoom, alive);
  };

  const focusPoints = (points) => {
    const map = mapInstanceRef.current;
    if (!map || points.length === 0) return;
    if (points.length === 1) return flyToPoint(points[0]);
    flightIdRef.current++;
    const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
    map.flyToBounds(bounds, { padding: [70, 70], maxZoom: 16, duration: 1.6 });
  };

  const handleImportFile = async (file) => {
    const used = await imp.importFile(file);
    if (used) {
      setSelected(null);
      focusPoints(used);
    }
  };

  const handleSelectPoint = (pt) => {
    setSelected(null);
    flyToPoint(pt);
  };

  // When opened from the 2D page: fly to a clicked imported point,
  // or show all imported points if nothing else was requested.
  useEffect(() => {
    const t = setTimeout(() => {
      if (initialPoint) flyToPoint(initialPoint);
      else if (!initialSelected && importedPoints.length > 0) focusPoints(importedPoints);
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectLake = (lake) => {
    setSelected(lake);
    flyToLake(lake);
  };

  const handleResetView = () => {
    setSelected(null);
    const myFlight = ++flightIdRef.current;
    const map = mapInstanceRef.current;
    const layer = imageryRef.current;
    if (!map || !layer) return;
    const alive = () =>
      mapInstanceRef.current === map && flightIdRef.current === myFlight;
    travelTo(map, layer, INDIA_CENTER, INDIA_ZOOM, alive);
  };

  return (
    <div className="h-screen w-full flex bg-[#020817] text-slate-100 overflow-hidden">
      <style>{MARKER_CSS}</style>

      <MapSidebar
        onBack={onBack}
        {...filterProps}
        selectedId={selected?.id}
        onSelectLake={handleSelectLake}
        onHoverLake={preloadTilesFor}
        importedPoints={importedPoints}
        importInfo={imp.info}
        importError={imp.error}
        onImportFile={handleImportFile}
        onClearImport={imp.clear}
        onSelectPoint={handleSelectPoint}
        onReset={handleResetView}
      />

      <div className="relative flex-1 h-full">
        {/* backdrop-blur removed on overlays: blurring a live-animating map is very expensive */}
        <div className="absolute top-4 left-14 z-[1000] px-3 py-1.5 rounded-lg bg-[#051225]/95 border border-cyan-400/30 text-xs font-semibold text-cyan-300 flex items-center gap-2 shadow-lg">
          <Crosshair className="w-3.5 h-3.5" />
          2D • Satellite
        </div>

        {selected && (
          <div className="absolute bottom-6 left-6 z-[1000] w-72 p-4 rounded-2xl bg-[#051225]/95 border border-cyan-400/30 shadow-2xl">
            <p className="text-[10px] uppercase tracking-widest text-cyan-300 font-semibold">
              {selected.city}
            </p>
            <h2 className="text-lg font-bold text-white mt-0.5">{selected.name}</h2>
            <p className="text-xs text-slate-400 font-mono mt-1">
              {selected.lat.toFixed(4)}° N, {selected.lng.toFixed(4)}° E
            </p>
            <div className="grid grid-cols-2 gap-2 mt-3">
              <div className="p-2 rounded-lg bg-slate-900/90 border border-slate-800">
                <div className="text-[10px] text-slate-400">NDWI</div>
                <div className="text-sm font-bold text-cyan-300">{selected.ndwi}</div>
              </div>
              <div className="p-2 rounded-lg bg-slate-900/90 border border-slate-800">
                <div className="text-[10px] text-slate-400">NDCI</div>
                <div className="text-sm font-bold text-emerald-300">{selected.ndci}</div>
              </div>
            </div>
          </div>
        )}

        {/* Dark background so unloaded tiles don't flash grey/white */}
        <div ref={mapContainerRef} className="w-full h-full bg-[#06101f]" />
      </div>
    </div>
  );
}