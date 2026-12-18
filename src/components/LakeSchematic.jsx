import { useId } from 'react';

const W = 800;
const H = 600;
const CX = 400;
const CY = 295;

/* ---------- deterministic shape per lake ---------- */

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function blobPoints(seed, scale = 1) {
  const rand = rng(seed);
  const n = 9;
  const phase = rand() * Math.PI;
  return Array.from({ length: n }, (_, i) => {
    const ang = phase + (i / n) * Math.PI * 2;
    const k = (0.8 + rand() * 0.3) * scale;
    return [CX + Math.cos(ang) * 235 * k, CY + Math.sin(ang) * 165 * k];
  });
}

// closed Catmull-Rom spline -> smooth cubic bezier path
function smoothPath(pts) {
  const n = pts.length;
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${c1[0].toFixed(1)} ${c1[1].toFixed(1)}, ${c2[0].toFixed(1)} ${c2[1].toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d + ' Z';
}

/**
 * Schematic lake map for one analysis layer (placeholder data, like the design).
 * Props: lakeId, layerId, ndci (number, drives algae intensity), zoom (1 = default)
 */
export default function LakeSchematic({ lakeId, layerId, ndci = 0.15, zoom = 1 }) {
  const uid = useId().replace(/:/g, '');
  const seed = hash(lakeId);
  const pts = blobPoints(seed);
  const blob = smoothPath(pts);
  const buffer = smoothPath(blobPoints(seed, 1.22));
  const inner = smoothPath(blobPoints(seed, 0.9));
  const rand = rng(seed ^ 0x9e3779b9);
  const intensity = Math.min(1, Math.max(0.15, ndci * 2.4));

  // blotches for NDCI / NDTI
  const blotches = Array.from({ length: 6 }, () => ({
    x: CX + (rand() - 0.5) * 380,
    y: CY + (rand() - 0.5) * 230,
    r: 40 + rand() * 70,
  }));
  const flags = [pts[1], pts[5]];

  const grid = [];
  for (let x = 0; x <= W; x += 50) grid.push(<line key={`x${x}`} x1={x} y1={0} x2={x} y2={H} />);
  for (let y = 0; y <= H; y += 50) grid.push(<line key={`y${y}`} x1={0} y1={y} x2={W} y2={y} />);

  const clip = `clip-${uid}`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full block"
      role="img"
      aria-label={`${layerId} schematic`}
    >
      <defs>
        <clipPath id={clip}>
          <path d={blob} />
        </clipPath>
        <radialGradient id={`ndti-${uid}`} cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#5aa0d6" />
          <stop offset="70%" stopColor="#8aa59b" />
          <stop offset="100%" stopColor="#a8854f" />
        </radialGradient>
        <filter id={`blur-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="22" />
        </filter>
      </defs>

      <rect width={W} height={H} fill="#2a3320" />
      <g stroke="#3b4730" strokeWidth="1" opacity="0.55">{grid}</g>

      <g transform={`translate(${CX} ${CY}) scale(${zoom}) translate(${-CX} ${-CY})`}>
        {/* roads */}
        <path d="M 0 505 C 200 495, 520 530, 800 495" stroke="#6b6858" strokeWidth="9" fill="none" opacity="0.8" />
        <path d="M 22 0 C 34 160, 36 330, 62 600" stroke="#5b5a4d" strokeWidth="6" fill="none" opacity="0.7" />

        {layerId === 'ndwi' && (
          <path d={blob} fill="#3348d4" stroke="#ffffff" strokeWidth="2.5" />
        )}

        {layerId === 'ndci' && (
          <>
            <path d={blob} fill="#1f56c4" />
            <g clipPath={`url(#${clip})`} filter={`url(#blur-${uid})`}>
              {blotches.map((b, i) => (
                <circle
                  key={i}
                  cx={b.x}
                  cy={b.y}
                  r={b.r}
                  fill={i % 3 === 0 ? '#facc15' : '#22c55e'}
                  opacity={0.35 + intensity * 0.55}
                />
              ))}
            </g>
            <path d={blob} fill="none" stroke="#ffffff" strokeWidth="2.5" />
          </>
        )}

        {layerId === 'ndti' && (
          <>
            <path d={blob} fill={`url(#ndti-${uid})`} />
            <g clipPath={`url(#${clip})`} filter={`url(#blur-${uid})`}>
              {blotches.slice(0, 4).map((b, i) => (
                <circle key={i} cx={b.x} cy={b.y} r={b.r} fill="#7a4b22" opacity="0.45" />
              ))}
            </g>
            <path d={blob} fill="none" stroke="#ffffff" strokeWidth="2.5" />
          </>
        )}

        {layerId === 'encroachment' && (
          <>
            <path d={buffer} fill="none" stroke="#fbbf24" strokeWidth="2" strokeDasharray="9 7" />
            <path d={blob} fill="#2b3f9a" fillOpacity="0.55" stroke="#ffffff" strokeWidth="2.5" />
            {flags.map(([x, y], i) => (
              <g key={i}>
                <circle cx={x} cy={y} r="20" fill="#f43f5e" opacity="0.25" />
                <circle cx={x} cy={y} r="9" fill="#f43f5e" stroke="#fff" strokeWidth="2" />
                <text x={x + 16} y={y - 14} fill="#fecdd3" fontSize="15" fontWeight="600">
                  Flag {i + 1}
                </text>
              </g>
            ))}
          </>
        )}

        {layerId === 'sar' && (
          <>
            <path d={buffer} fill="none" stroke="#22d3ee" strokeWidth="2" strokeDasharray="9 7" opacity="0.8" />
            <path d={blob} fill="#0b0f14" stroke="#e5e7eb" strokeWidth="2.5" />
            <path d={inner} fill="#161b22" />
          </>
        )}
      </g>
    </svg>
  );
}
