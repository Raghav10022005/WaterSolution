// Procedural terrain + bathymetry for the 3D view (placeholder until a real DEM is connected).
// One deterministic terrain per lake id, so every lake always looks the same.

export const W = 16; // block width  (x)
export const D = 11; // block depth  (z)
export const NX = 200; // grid cells along x
export const NZ = 140; // grid cells along z
export const BOTTOM = -0.95; // underside of the land block (kept thin)
export const M_PER_UNIT = 10; // 1 scene unit = 10 m of water level (exaggerated for reading)
export const TERRACES = 6; // number of depth layers in the lake basin

export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rng(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function makeTerrain(lakeId) {
  const rand = rng(hash(lakeId));
  const angle = (rand() - 0.5) * 0.8;
  const ax = 4.5 + rand() * 0.5;
  const az = 2.0 + rand() * 0.5;
  const p1 = rand() * 6.28;
  const p2 = rand() * 6.28;
  const p3 = rand() * 6.28;
  const q1 = rand() * 6.28;
  const q2 = rand() * 6.28;
  const depth = 0.45 + rand() * 0.3; // max depth below FRL, in scene units
  const T = depth / TERRACES; // thickness of one depth layer
  // two submerged shoals (shallower humps) so the lake bed is not a smooth bowl
  const shoals = [0, 1].map(() => ({ x: (rand() - 0.5) * 1.1, z: (rand() - 0.5) * 0.9, r: 0.14 + rand() * 0.1, a: 0.22 + rand() * 0.14 }));
  const cx = (rand() - 0.5) * 1.2;
  const cz = (rand() - 0.5) * 0.8;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  const radius = (th) =>
    1 + 0.12 * Math.cos(3 * th + p1) + 0.08 * Math.cos(5 * th + p2) + 0.07 * Math.cos(2 * th + p3);

  // s < 1 inside the lake outline (at FRL), s = 1 on the shoreline, s > 1 on land
  const locate = (x, z) => {
    const dx = x - cx;
    const dz = z - cz;
    const xr = (cosA * dx + sinA * dz) / ax;
    const zr = (-sinA * dx + cosA * dz) / az;
    const th = Math.atan2(zr, xr);
    return { s: Math.hypot(xr, zr) / radius(th), th, xr, zr };
  };

  const noise = (x, z) =>
    Math.sin(x * 1.1 + q1) * Math.cos(z * 1.3 + q2) * 0.6 +
    Math.sin(x * 2.7 + q2) * Math.sin(z * 2.3 + q1) * 0.4;

  // Natural bathymetry: gentle shelf near the shore, steeper slope, flat deep basin, a deeper
  // channel along the long axis and a couple of shoals. The land around the lake is raised into
  // proper banks, so the water sits visibly BELOW the surrounding ground.
  const BANK = 0.34;
  const heightAt = (x, z) => {
    const { s, xr, zr } = locate(x, z);
    if (s < 1) {
      const t = Math.min(1, (1 - s) / 0.8);
      const shape = t * t * (3 - 2 * t);
      const channel = 0.16 * shape * Math.exp(-zr * zr * 5);
      let h = -depth * (shape + channel);
      for (const m of shoals) {
        h += depth * m.a * Math.exp(-((xr - m.x) ** 2 + (zr - m.z) ** 2) / (2 * m.r * m.r)) * shape;
      }
      h += 0.05 * depth * noise(x * 1.9, z * 1.9) * shape;
      return Math.min(h, -0.012 * shape);
    }
    const bank = BANK * (1 - Math.exp(-(s - 1) * 7));
    const hills = 0.11 * noise(x * 0.55, z * 0.55) * smooth(1.2, 2.4, s) + 0.025 * noise(x * 1.6, z * 1.6) * smooth(1, 1.6, s);
    return bank + hills;
  };

  const heights = new Float32Array((NX + 1) * (NZ + 1));
  let minH = 0;
  let areaFRL = 0;
  let storageFRL = 0;
  for (let iz = 0; iz <= NZ; iz++) {
    for (let ix = 0; ix <= NX; ix++) {
      const x = -W / 2 + (ix * W) / NX;
      const z = -D / 2 + (iz * D) / NZ;
      const h = heightAt(x, z);
      heights[iz * (NX + 1) + ix] = h;
      if (h < minH) minH = h;
      if (h < 0) {
        areaFRL++;
        storageFRL += -h;
      }
    }
  }

  return { id: lakeId, heights, heightAt, locate, radius, depth, maxDepth: -minH, terraceH: T, minH, areaFRL, storageFRL, cx, cz, ax, az, cosA, sinA };
}

// Points on a contour of the lake outline. scale 1 = shoreline at FRL, >1 = buffer ring
export function shorelinePoints(t, scale = 1, n = 200) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const th = (i / n) * Math.PI * 2;
    const rho = t.radius(th) * scale;
    const xr = rho * Math.cos(th) * t.ax;
    const zr = rho * Math.sin(th) * t.az;
    pts.push([t.cx + t.cosA * xr - t.sinA * zr, t.cz + t.sinA * xr + t.cosA * zr]);
  }
  return pts;
}

// A point at normalised radius s (0 = centre, 1 = shore) in direction th
export function pointAt(t, s, th) {
  const rho = t.radius(th) * s;
  const xr = rho * Math.cos(th) * t.ax;
  const zr = rho * Math.sin(th) * t.az;
  return [t.cx + t.cosA * xr - t.sinA * zr, t.cz + t.sinA * xr + t.cosA * zr];
}

// Spread area / storage / max depth for a water level (scene units, 0 = FRL)
export function lakeStats(t, level) {
  let area = 0;
  let storage = 0;
  const hs = t.heights;
  for (let i = 0; i < hs.length; i++) {
    const d = level - hs[i];
    if (d > 0) {
      area++;
      storage += d;
    }
  }
  return {
    areaPct: Math.round((area / t.areaFRL) * 100),
    storagePct: Math.round((storage / t.storageFRL) * 100),
    maxDepthM: Math.max(0, level - t.minH) * M_PER_UNIT,
  };
}

// Ground profile through the lake centre (cross-section A-A')
export function profile(t, n = 160) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const x = -W / 2 + (i / n) * W;
    out.push({ x, h: t.heightAt(x, t.cz) });
  }
  return out;
}

// 12 monthly "SAR area" values (sample data), 0..1
export function storageTrend(lakeId) {
  const rand = rng(hash(lakeId + ':trend'));
  return Array.from({ length: 12 }, (_, m) => {
    const season = 0.5 - 0.5 * Math.cos(((m - 2) / 12) * Math.PI * 2); // peaks around Sep
    return Math.min(1, Math.max(0.12, 0.25 + 0.6 * season + (rand() - 0.5) * 0.12));
  });
}