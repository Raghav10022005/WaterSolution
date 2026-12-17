import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ArrowLeft, MapPin, RotateCcw, Crosshair } from 'lucide-react';
import { ALL_WATER_BODIES } from '../data/waterBodies';

const INDIA_CENTER = [20.5937, 78.9629];
const INDIA_ZOOM = 5;

export default function MapView({ initialSelected = null, onBack }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const [selected, setSelected] = useState(initialSelected);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: INDIA_CENTER,
      zoom: INDIA_ZOOM,
      zoomControl: true,
    });

    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles &copy; Esri',
        maxZoom: 18,
      }
    ).addTo(map);

    L.tileLayer(
      'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      { maxZoom: 18 }
    ).addTo(map);

    ALL_WATER_BODIES.forEach((lake) => {
      const marker = L.circleMarker([lake.lat, lake.lng], {
        radius: 9,
        fillColor: lake.color,
        color: '#ffffff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.9,
      }).addTo(map);

      marker.bindTooltip(lake.name, { direction: 'top', offset: [0, -8] });

      marker.on('click', () => {
        setSelected(lake);
        map.flyTo([lake.lat, lake.lng], lake.zoom, { duration: 2.0 });
      });
    });

    mapInstanceRef.current = map;

    // Auto zoom-in animation when opened from the dropdowns
    if (initialSelected) {
      setTimeout(() => {
        map.flyTo(
          [initialSelected.lat, initialSelected.lng],
          initialSelected.zoom,
          { duration: 2.2 }
        );
      }, 300);
    }

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [initialSelected]);

  const handleSelectLake = (lake) => {
    setSelected(lake);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([lake.lat, lake.lng], lake.zoom, {
        duration: 2.0,
      });
    }
  };

  const handleResetView = () => {
    setSelected(null);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo(INDIA_CENTER, INDIA_ZOOM, {
        duration: 1.6,
      });
    }
  };

  return (
    <div className="h-screen w-full flex bg-[#020817] text-slate-100 overflow-hidden">
      <aside className="w-72 shrink-0 bg-[#051225] border-r border-slate-800/80 flex flex-col justify-between p-5">
        <div className="overflow-y-auto">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs text-cyan-300 hover:text-cyan-200 mb-5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Overview
          </button>

          <div className="flex items-center gap-3 mb-6">
            <img
              src="/pravaah-logo.png"
              alt="Pravaah.ai"
              className="w-9 h-9 rounded-lg object-cover ring-1 ring-cyan-400/40"
            />
            <div>
              <h1 className="font-display text-lg font-bold text-white leading-none">
                Pravaah<span className="text-cyan-400">.ai</span>
              </h1>
              <p className="text-[10px] uppercase tracking-widest text-slate-400 mt-1">
                2D Satellite Map
              </p>
            </div>
          </div>

          <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-3">
            Select Water Body to Zoom
          </p>

          <div className="space-y-2">
            {ALL_WATER_BODIES.map((lake) => {
              const isSelected = selected?.id === lake.id;
              return (
                <button
                  key={lake.id}
                  onClick={() => handleSelectLake(lake)}
                  className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-500/15 border-cyan-400/50 text-white'
                      : 'bg-slate-900/60 border-slate-800 hover:border-cyan-500/30 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{lake.name}</span>
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: lake.color }}
                    />
                  </div>
                  <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                    <MapPin className="w-3 h-3" />
                    {lake.city}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <button
          onClick={handleResetView}
          className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset to India View
        </button>
      </aside>

      <div className="relative flex-1 h-full">
        <div className="absolute top-4 left-14 z-[1000] px-3 py-1.5 rounded-lg bg-[#051225]/85 backdrop-blur-md border border-cyan-400/30 text-xs font-semibold text-cyan-300 flex items-center gap-2 shadow-lg">
          <Crosshair className="w-3.5 h-3.5" />
          2D • Satellite
        </div>

        {selected && (
          <div className="absolute bottom-6 left-6 z-[1000] w-72 p-4 rounded-2xl bg-[#051225]/90 backdrop-blur-md border border-cyan-400/30 shadow-2xl">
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

        <div ref={mapContainerRef} className="w-full h-full" />
      </div>
    </div>
  );
}
