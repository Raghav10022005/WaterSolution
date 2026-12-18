/* ---------- JSON import (lat / lng) ---------- */

export const IMPORT_COLOR = '#a78bfa';
export const MAX_IMPORT_POINTS = 1000;

const pick = (obj, keys) => {
  const lower = {};
  Object.keys(obj).forEach((k) => (lower[k.toLowerCase()] = obj[k]));
  for (const k of keys) if (lower[k] !== undefined && lower[k] !== null) return lower[k];
  return undefined;
};

const validLatLng = (lat, lng) =>
  Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

// Accepts: [{lat,lng,name?}], [{latitude,longitude}], [[lat,lng]],
// GeoJSON (Feature / FeatureCollection with Point), or {points|locations|data: [...]}
export function extractPoints(data) {
  let items = [];
  if (Array.isArray(data)) items = data;
  else if (data && typeof data === 'object') {
    if (data.type === 'FeatureCollection' && Array.isArray(data.features)) items = data.features;
    else if (data.type === 'Feature') items = [data];
    else {
      const list = ['points', 'locations', 'data', 'coordinates', 'items', 'waterbodies', 'lakes']
        .map((k) => data[k])
        .find(Array.isArray);
      items = list || [data];
    }
  }

  const points = [];
  let skipped = 0;

  items.forEach((item, i) => {
    let lat;
    let lng;
    let name;
    let zoom;

    if (Array.isArray(item) && item.length >= 2) {
      lat = Number(item[0]);
      lng = Number(item[1]);
      if (Math.abs(lat) > 90 && Math.abs(lng) <= 90) [lat, lng] = [lng, lat];
    } else if (item && typeof item === 'object') {
      if (item.type === 'Feature' && item.geometry?.type === 'Point') {
        const [x, y] = item.geometry.coordinates || [];
        lng = Number(x);
        lat = Number(y);
        name = item.properties ? pick(item.properties, ['name', 'title', 'label', 'id']) : undefined;
      } else {
        lat = Number(pick(item, ['lat', 'latitude', 'y']));
        lng = Number(pick(item, ['lng', 'lon', 'long', 'longitude', 'x']));
        name = pick(item, ['name', 'title', 'label', 'id']);
        zoom = Number(pick(item, ['zoom']));
      }
    }

    if (!validLatLng(lat, lng)) {
      skipped++;
      return;
    }
    points.push({
      id: `import-${i}`,
      name: name !== undefined ? String(name) : `Point ${points.length + 1}`,
      lat,
      lng,
      zoom: Number.isFinite(zoom) && zoom > 0 ? Math.min(zoom, 18) : 15,
    });
  });

  return { points, skipped };
}

// Turns an imported point into a "water body" the 2D analysis page can show.
// NDWI / NDCI are placeholders until real satellite values are connected.
export function pointToLake(pt) {
  const seed = Math.abs(Math.round(pt.lat * 1e4) + Math.round(pt.lng * 1e4));
  return {
    ...pt,
    imported: true,
    city: `Imported · ${pt.lat.toFixed(4)}° N, ${pt.lng.toFixed(4)}° E`,
    status: 'Imported location',
    color: IMPORT_COLOR,
    ndwi: (0.55 + (seed % 20) / 100).toFixed(2),
    ndci: (0.08 + (seed % 25) / 100).toFixed(2),
  };
}