import { useMemo, useState } from 'react';
import { FileText, Minus, Plus } from 'lucide-react';
import { LAYERS, WORKFLOW_STEPS } from '../data/layers';
import LakeSchematic from '../components/LakeSchematic';
import LakePageSidebar from '../components/LakePageSidebar';

// Stable pseudo-random sample numbers per lake (placeholders until real data is wired)
function sampleStats(lake) {
  let h = 0;
  for (const c of lake.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const flags =
    lake.id === 'ambazari' ? 2 : lake.status === 'Encroachment Alert' ? 3 : h % 3;
  return {
    spread: lake.id === 'ambazari' ? 128 : 40 + (h % 380),
    ndti: (0.05 + ((h >>> 3) % 14) / 100).toFixed(2),
    flags,
  };
}

const STEP_DOT = {
  done: 'bg-cyan-400',
  pending: 'border border-amber-400 bg-transparent',
  todo: 'border border-slate-500 bg-transparent',
};

export default function WaterBodyDetail({
  lake,
  onSelectLake,
  onBack,
  onOpen3D,
  onCompare,
  onReport,
  locationImport, // shared imported-points state from App
  onResetToIndia, // () => void
}) {
  const [layerId, setLayerId] = useState('ndwi');
  const [zoom, setZoom] = useState(1);
  const [note, setNote] = useState('');

  const layer = LAYERS.find((l) => l.id === layerId) || LAYERS[0];
  const stats = useMemo(() => sampleStats(lake), [lake]);

  const handleOpen3D = () => {
    if (onOpen3D) onOpen3D(lake);
    else setNote('3D view is not built yet.');
  };

  const statCards = [
    { label: 'Water spread', value: `${stats.spread} ha`, sub: 'SAR, latest pass', sample: true },
    { label: 'NDCI mean', value: lake.ndci, sub: '[sample] water pixels' },
    { label: 'NDTI mean', value: stats.ndti, sub: '[sample] water pixels' },
    { label: 'Encroachment flags', value: String(stats.flags), sub: 'Unverified' },
  ];

  return (
    <div className="h-screen w-full flex bg-[#050b17] text-slate-100 overflow-hidden">
      {/* ---------------- left sidebar (shared with the map page) ---------------- */}
      <LakePageSidebar
        lake={lake}
        onSelectLake={onSelectLake}
        onBack={onBack}
        viewMode="2d"
        onViewModeChange={(mode) => {
          if (mode === '3d') handleOpen3D();
        }}
        onResetToIndia={onResetToIndia}
        locationImport={locationImport}
      />

      {/* ---------------- main ---------------- */}
      <main className="flex-1 min-w-0 flex flex-col min-h-0">
        <header className="shrink-0 px-6 pt-5 pb-4 border-b border-slate-800/70">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-2xl font-bold text-white">{lake.name}</h2>
            <span
              className="px-2 py-0.5 rounded-full text-[10px] font-semibold border"
              style={{ color: lake.color, borderColor: `${lake.color}66`, backgroundColor: `${lake.color}14` }}
            >
              {lake.status}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {lake.city} · Image date [YYYY-MM-DD] · Source: Sentinel-2 L2A
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {LAYERS.map((l) => {
              const active = l.id === layerId;
              return (
                <button
                  key={l.id}
                  onClick={() => setLayerId(l.id)}
                  className={`px-4 py-2 rounded-full border text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-cyan-500/15 border-cyan-300/70 text-cyan-200'
                      : 'bg-slate-900/70 border-slate-700 text-slate-300 hover:border-cyan-500/40'
                  }`}
                >
                  {l.tab}
                </button>
              );
            })}
            <div className="group relative ml-1">
              <button
                onClick={() => onReport?.(lake)}
                aria-describedby="tip-report"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-[#04121c] text-xs font-bold transition cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                Report
              </button>
              {/* shown on hover */}
              <span id="tip-report" role="tooltip" className="pointer-events-none absolute z-50 rounded-lg border border-cyan-400/60 bg-[#0a2a3d] px-3 py-1.5 text-center text-[11px] font-medium leading-snug text-cyan-100 shadow-[0_0_12px_rgba(34,211,238,0.25)] opacity-0 transition-opacity group-hover:opacity-100 group-has-[:focus-visible]:opacity-100 top-full left-1/2 -translate-x-1/2 mt-2 w-44">
                <span aria-hidden="true" className="absolute -top-[5px] left-1/2 -ml-1 w-2 h-2 rotate-45 border-l border-t border-cyan-400/60 bg-[#0a2a3d]" />
                {onReport ? "Get a summary of this lake's findings" : 'Lake findings report · coming soon'}
              </span>
            </div>
          </div>
        </header>

        <div className="flex-1 min-h-0 flex gap-4 p-5">
          {/* map panel */}
          <section className="relative flex-1 min-w-0 rounded-2xl overflow-hidden border border-slate-800 bg-[#2a3320]">
            <LakeSchematic lakeId={lake.id} layerId={layer.id} ndci={parseFloat(lake.ndci)} zoom={zoom} />

            <div className="absolute top-4 left-4 px-3 py-1.5 rounded-lg bg-[#07101f]/90 border border-slate-700/70 text-[11px] text-slate-200">
              {layer.mapLabel}
            </div>

            <div className="absolute top-4 right-4 flex flex-col rounded-xl overflow-hidden border border-slate-700/70 bg-[#07101f]/90">
              <button
                onClick={() => setZoom((z) => Math.min(1.8, +(z + 0.2).toFixed(2)))}
                className="w-9 h-9 flex items-center justify-center text-slate-100 hover:bg-slate-700/50 cursor-pointer"
                aria-label="Zoom in"
              >
                <Plus className="w-4 h-4" />
              </button>
              <div className="h-px bg-slate-700/70" />
              <button
                onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(2)))}
                className="w-9 h-9 flex items-center justify-center text-slate-100 hover:bg-slate-700/50 cursor-pointer"
                aria-label="Zoom out"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>

            <div className="absolute bottom-4 left-4 w-56 p-3 rounded-xl bg-[#07101f]/92 border border-slate-700/70">
              <p className="text-[11px] font-semibold text-slate-100">{layer.legendTitle}</p>
              <div className="mt-2 h-2 rounded-full" style={{ background: layer.gradient }} />
              <div className="mt-1.5 flex justify-between text-[10px] text-slate-400">
                <span>{layer.legendMin}</span>
                <span>{layer.legendMax}</span>
              </div>
            </div>
          </section>

          {/* right panel */}
          <section className="w-80 shrink-0 flex flex-col gap-3 min-h-0 overflow-y-auto pr-1 [scrollbar-width:thin] [scrollbar-color:rgba(34,211,238,0.35)_transparent]">
            <div className="p-4 rounded-2xl bg-[#07101f] border border-slate-800">
              <p className="text-[10px] uppercase tracking-widest text-slate-400">Active layer</p>
              <h3 className="font-display text-lg font-bold text-white mt-1">{layer.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{layer.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {statCards.map((c) => (
                <div key={c.label} className="p-3 rounded-2xl bg-[#07101f] border border-slate-800">
                  <p className="text-[11px] text-slate-400">{c.label}</p>
                  <p className="font-display text-xl font-bold text-white mt-1 leading-tight">
                    {c.sample && <span className="block text-[11px] font-normal text-slate-500">[sample]</span>}
                    {c.value}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-1">{c.sub}</p>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-2xl bg-[#07101f] border border-slate-800">
              <p className="text-[10px] uppercase tracking-widest text-slate-400 mb-3">Workflow status</p>
              <ul className="space-y-2.5">
                {WORKFLOW_STEPS.map((s) => (
                  <li key={s.text} className="flex items-start gap-3">
                    <span className={`mt-1 shrink-0 w-2.5 h-2.5 rounded-full ${STEP_DOT[s.state]}`} />
                    <span
                      className={`text-xs leading-snug ${
                        s.state === 'pending' ? 'text-amber-300' : s.state === 'todo' ? 'text-slate-400' : 'text-slate-200'
                      }`}
                    >
                      {s.text}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="group relative shrink-0">
              <button
                onClick={() => onCompare?.(lake)}
                aria-describedby="tip-compare"
                className="w-full py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-[#04121c] text-sm font-bold transition cursor-pointer"
              >
                Compare
              </button>
              {/* shown on hover, above the button so the panel does not cut it off */}
              <span id="tip-compare" role="tooltip" className="pointer-events-none absolute z-50 rounded-lg border border-cyan-400/60 bg-[#0a2a3d] px-3 py-1.5 text-center text-[11px] font-medium leading-snug text-cyan-100 shadow-[0_0_12px_rgba(34,211,238,0.25)] opacity-0 transition-opacity group-hover:opacity-100 group-has-[:focus-visible]:opacity-100 bottom-full left-0 right-0 mb-2">
                <span aria-hidden="true" className="absolute -bottom-[5px] left-1/2 -ml-1 w-2 h-2 rotate-45 border-r border-b border-cyan-400/60 bg-[#0a2a3d]" />
                See how this lake has changed over time, side by side in 3D.
              </span>
            </div>
            {note && <p className="text-[11px] text-slate-400 text-center -mt-1">{note}</p>}
          </section>
        </div>
      </main>
    </div>
  );
}