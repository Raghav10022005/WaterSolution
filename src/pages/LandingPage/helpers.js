export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function fadeBand(p, start, end, feather = 0.08) {
  if (p < start || p > end) return 0;
  if (p < start + feather) return (p - start) / feather;
  if (p > end - feather) return (end - p) / feather;
  return 1;
}

export function projectIndia(lon, lat, scale) {
  const x = (lon - 79.0) * Math.cos((22.5 * Math.PI) / 180) * scale;
  const y = -(lat - 22.5) * scale;
  return [x, y];
}