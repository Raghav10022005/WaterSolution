import { useMemo } from 'react';
import { W, profile, storageTrend } from '../utils/terrain3d';

const VW = 240;
const VH = 118;

/** Ground profile through the lake with the current water level (sample data). */
export function CrossSection({ terrain, level }) {
  const pts = useMemo(() => profile(terrain, 160), [terrain]);

  const yMin = terrain.minH - 0.2;
  const yMax = 0.55;
  const X = (x) => ((x + W / 2) / W) * VW;
  const Y = (h) => 8 + ((yMax - h) / (yMax - yMin)) * (VH - 8 - 20);

  const ground =
    `M ${X(pts[0].x)} ${VH - 16} ` +
    pts.map((p) => `L ${X(p.x).toFixed(1)} ${Y(p.h).toFixed(1)}`).join(' ') +
    ` L ${X(pts[pts.length - 1].x)} ${VH - 16} Z`;

  // water = the part of the profile that is below the level
  const wet = pts.filter((p) => p.h < level);
  let water = '';
  if (wet.length > 1) {
    const i0 = pts.indexOf(wet[0]);
    const i1 = pts.indexOf(wet[wet.length - 1]);
    const seg = pts.slice(i0, i1 + 1);
    water =
      `M ${X(seg[0].x).toFixed(1)} ${Y(level).toFixed(1)} ` +
      seg.map((p) => `L ${X(p.x).toFixed(1)} ${Y(Math.min(p.h, level)).toFixed(1)}`).join(' ') +
      ` L ${X(seg[seg.length - 1].x).toFixed(1)} ${Y(level).toFixed(1)} Z`;
  }

  return (
    <div className="p-4 rounded-2xl bg-[#07101f] border border-slate-800">
      <div className="flex items-center justify-between mb-2">
        <p className="text-[10px] uppercase tracking-widest text-slate-400">Cross-section A–A′</p>
        <p className="text-[10px] text-slate-500">[sample] profile</p>
      </div>
      <svg viewBox={`0 0 ${VW} ${VH}`} className="w-full block">
        <path d={ground} fill="#7a5230" />
        {water && <path d={water} fill="#1b78c4" />}
        <line x1="0" x2={VW} y1={Y(0)} y2={Y(0)} stroke="#fbbf24" strokeWidth="1" strokeDasharray="4 3" />
        <text x={VW - 4} y={Y(0) - 3} textAnchor="end" fontSize="7" fill="#fbbf24">FRL</text>
        {level !== 0 && (
          <line x1="0" x2={VW} y1={Y(level)} y2={Y(level)} stroke="#67e8f9" strokeWidth="1" />
        )}
        <text x={VW / 2} y={Y(level) + 11} textAnchor="middle" fontSize="7" fill="#e2e8f0">Current level</text>
        <text x={VW / 2} y={VH - 5} textAnchor="middle" fontSize="7" fill="#cbd5e1">Bed (bathymetry)</text>
      </svg>
    </div>
  );
}

const MONTHS = ['Jan', '', '', '', '', '', '', '', '', '', '', 'Dec'];

/** Last 12 SAR passes: water spread as bars (sample data). */
export function StorageTrend({ lakeId }) {
  const data = useMemo(() => storageTrend(lakeId), [lakeId]);
  return (
    <div className="p-4 rounded-2xl bg-[#07101f] border border-slate-800">
      <div className="flex items-start justify-between mb-3">
        <p className="text-[10px] uppercase tracking-widest text-slate-400 leading-snug">
          Storage trend ·<br />SAR
        </p>
        <p className="text-[10px] text-slate-500 text-right leading-snug">
          [sample] last 12
          <br />
          passes
        </p>
      </div>
      <div className="flex items-end gap-1.5 h-24 border-b border-slate-700/70">
        {data.map((v, i) => (
          <div
            key={i}
            className="flex-1 rounded-t-sm"
            style={{
              height: `${Math.round(v * 100)}%`,
              background: i < 5 ? '#22d3ee' : i < 7 ? '#14a9c9' : '#0f8fb0',
            }}
            title={`Pass ${i + 1}: ${Math.round(v * 100)}%`}
          />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] text-slate-400">
        <span>{MONTHS[0]}</span>
        <span>Monsoon (SAR only)</span>
        <span>{MONTHS[11]}</span>
      </div>
    </div>
  );
}