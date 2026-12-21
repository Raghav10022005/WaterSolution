import { useMemo, useRef, useState } from 'react';
import { FileText, Minus, Plus, RotateCcw, RotateCw, Navigation } from 'lucide-react';
import LakePageSidebar from '../components/LakePageSidebar';
import LayerToggles from '../components/LayerToggles';
import LakeScene3D from '../components/LakeScene3D';
import { CrossSection, StorageTrend } from '../components/LakeCharts3D';
import { makeTerrain, lakeStats, M_PER_UNIT, TERRACES } from '../utils/terrain3d';

const OVERLAYS = [
  {
    id: 'water',
    tab: 'Water',
    badge: 'Overlay: True-colour water surface',
    legendTitle: 'Water colour shows depth',
    left: 'Shallow',
    right: 'Deep',
    gradient: 'linear-gradient(90deg, #29a3c2 0%, #1d6fa0 45%, #0b2a63 100%)',
  },
  {
    id: 'ndci',
    tab: 'NDCI · algae',
    badge: 'Overlay: NDCI · algae index',
    legendTitle: 'NDCI · algae intensity',
    left: 'Clear',
    right: 'Bloom',
    gradient: 'linear-gradient(90deg, #1d4ed8 0%, #22c55e 55%, #facc15 100%)',
  },
  {
    id: 'ndti',
    tab: 'NDTI · turbidity',
    badge: 'Overlay: NDTI · turbidity',
    legendTitle: 'NDTI · turbidity',
    left: 'Clear',
    right: 'Turbid',
    gradient: 'linear-gradient(90deg, #5aa0d6 0%, #b9a377 55%, #7a4b22 100%)',
  },
];

const LAYER_LIST = [
  { id: 'boundary', label: 'Boundary + buffer zone' },
  { id: 'structures', label: 'Suspected structures' },
  { id: 'samples', label: 'MPCB sample points' },
  { id: 'cutaway', label: 'Cutaway section' },
];

const MIN_STEP = -(TERRACES - 1); // drain down to the last depth layer
const MAX_STEP = 2; // flood above FRL

// one click = one depth layer of the basin
const levelLabel = (step, layerH) => {
  if (step === 0) return 'FRL';
  const m = Math.abs(step * layerH * M_PER_UNIT).toFixed(1);
  return `FRL ${step < 0 ? '−' : '+'}${m} m`;
};

export default function WaterBodyDetail3D({
  lake,
  onSelectLake,
  onBack,
  onShow2D,
  onReport,
  onResetToIndia,
  locationImport,
}) {
  const [mode, setMode] = useState('water');
  const [step, setStep] = useState(0);
  const [layers, setLayers] = useState({ boundary: true, structures: true, samples: true, cutaway: false });
  const [view, setView] = useState('oblique');
  const [probe, setProbe] = useState(null); // { x, y, depthM } under the pointer

  const sceneRef = useRef(null);
  const compassRef = useRef(null);

  const terrain = useMemo(() => makeTerrain(lake.id), [lake.id]);
  const level = step * terrain.terraceH;
  const stats = useMemo(() => lakeStats(terrain, level), [terrain, level]);
  const overlay = OVERLAYS.find((o) => o.id === mode) || OVERLAYS[0];

  const statCards = [
    { label: 'Water level (RL)', value: levelLabel(step, terrain.terraceH), sub: '' },
    { label: 'Spread area', value: `${stats.areaPct}%`, sample: true, sub: 'of FRL area' },
    { label: 'Est. storage', value: `${stats.storagePct}%`, sample: true, sub: 'of FRL capacity' },
    { label: 'Max depth', value: `${stats.maxDepthM.toFixed(1)} m`, sample: true, sub: '' },
  ];

  const iconBtn =
    'w-10 h-10 flex items-center justify-center text-slate-100 hover:bg-slate-700/50 cursor-pointer';

  return (
    <div className="h-screen w-full flex bg-[#050b17] text-slate-100 overflow-hidden">
      {/* left sidebar: same as the 2D page + a working Layers section */}
      <LakePageSidebar
        lake={lake}
        onSelectLake={onSelectLake}
        onBack={onBack}
        viewMode="3d"
        onViewModeChange={(m) => {
          if (m === '2d') onShow2D?.();
        }}
        onResetToIndia={onResetToIndia}
        locationImport={locationImport}
      >
        <LayerToggles
          layers={LAYER_LIST}
          state={layers}
          onToggle={(id) => setLayers((l) => ({ ...l, [id]: !l[id] }))}
        />
      </LakePageSidebar>

      <main className="flex-1 min-w-0 flex flex-col min-h-0">
        <header className="shrink-0 px-6 pt-5 pb-4 border-b border-slate-800/70">
          <h2 className="font-display text-2xl font-bold text-white">{lake.name} · 3D</h2>
          <p className="text-xs text-slate-400 mt-1">
            Terrain: DEM [source] · Bathymetry: [survey year] · Water level from SAR area +
            area-elevation-capacity curve · Image date [YYYY-MM-DD]
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {/* surface overlay tabs (top, like the 2D layer tabs) */}
            {OVERLAYS.map((o) => (
              <button
                key={o.id}
                onClick={() => setMode(o.id)}
                className={`px-4 py-2 rounded-full border text-xs font-semibold transition cursor-pointer ${
                  mode === o.id
                    ? 'bg-cyan-500/15 border-cyan-300/70 text-cyan-200'
                    : 'bg-slate-900/70 border-slate-700 text-slate-300 hover:border-cyan-500/40'
                }`}
              >
                {o.tab}
              </button>
            ))}

            <span className="mx-2 h-6 w-px bg-slate-700/70" />

            {/* water level */}
            <span className="text-xs text-slate-400">Water level</span>
            <button
              onClick={() => setStep((s) => Math.max(MIN_STEP, s - 1))}
              disabled={step <= MIN_STEP}
              className="w-9 h-9 rounded-lg bg-slate-900/80 border border-slate-700 flex items-center justify-center hover:border-cyan-500/50 disabled:opacity-40 cursor-pointer"
              aria-label="Lower water level"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="min-w-24 text-center text-sm font-display font-bold text-cyan-200 px-2">
              {levelLabel(step, terrain.terraceH)}
            </span>
            <button
              onClick={() => setStep((s) => Math.min(MAX_STEP, s + 1))}
              disabled={step >= MAX_STEP}
              className="w-9 h-9 rounded-lg bg-slate-900/80 border border-slate-700 flex items-center justify-center hover:border-cyan-500/50 disabled:opacity-40 cursor-pointer"
              aria-label="Raise water level"
            >
              <Plus className="w-4 h-4" />
            </button>

            <button
              onClick={() => onReport?.(lake)}
              className="ml-1 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-[#04121c] text-xs font-bold transition cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              Report
            </button>
          </div>
        </header>

        <div className="flex-1 min-h-0 flex gap-4 p-5">
          {/* 3D canvas */}
          <section
            className="relative flex-1 min-w-0 rounded-2xl overflow-hidden border border-slate-800"
            style={{ background: 'radial-gradient(ellipse at 50% 45%, #0f2a52 0%, #081633 55%, #050d20 100%)' }}
          >
            <LakeScene3D
              ref={sceneRef}
              terrain={terrain}
              mode={mode}
              level={level}
              layers={layers}
              view={view}
              ndci={parseFloat(lake.ndci)}
              onProbe={setProbe}
              onAzimuth={(az) => {
                if (compassRef.current) compassRef.current.style.transform = `rotate(${-az}rad)`;
              }}
            />

            {probe && (
              <div
                className="absolute z-10 pointer-events-none px-2.5 py-1.5 rounded-lg bg-[#07101f]/95 border border-cyan-300/50 text-[11px] text-cyan-100 shadow-lg"
                style={{ left: probe.x + 14, top: probe.y + 14 }}
              >
                Depth <span className="font-bold text-white">{probe.depthM.toFixed(1)} m</span>
                <span className="text-slate-400"> · [sample]</span>
              </div>
            )}

            <div className="absolute top-4 left-4 flex flex-wrap gap-2 pointer-events-none">
              <span className="px-3 py-1.5 rounded-lg bg-[#07101f]/90 border border-slate-700/70 text-[11px] text-slate-200">
                {overlay.badge}
              </span>
              <span className="px-3 py-1.5 rounded-lg bg-[#07101f]/90 border border-amber-400/30 text-[11px] text-amber-300">
                Flags unverified until field check
              </span>
            </div>

            <div className="absolute top-4 right-4 flex flex-col items-end gap-2">
              <button
                onClick={() => sceneRef.current?.reset()}
                title="Reset view"
                className="w-12 h-12 rounded-full bg-[#07101f]/90 border border-slate-700/70 flex items-center justify-center cursor-pointer"
              >
                <span ref={compassRef} className="block">
                  <Navigation className="w-5 h-5 text-rose-400 fill-rose-400/30" />
                </span>
              </button>
              <div className="grid grid-cols-2 rounded-xl overflow-hidden border border-slate-700/70 bg-[#07101f]/90 divide-x divide-y divide-slate-700/70">
                <button className={iconBtn} onClick={() => sceneRef.current?.rotate(-30)} aria-label="Rotate left">
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button className={iconBtn} onClick={() => sceneRef.current?.rotate(30)} aria-label="Rotate right">
                  <RotateCw className="w-4 h-4" />
                </button>
                <button className={iconBtn} onClick={() => sceneRef.current?.zoom(0.8)} aria-label="Zoom in">
                  <Plus className="w-4 h-4" />
                </button>
                <button className={iconBtn} onClick={() => sceneRef.current?.zoom(1.25)} aria-label="Zoom out">
                  <Minus className="w-4 h-4" />
                </button>
              </div>
              <button
                onClick={() => setView((v) => (v === 'oblique' ? 'top' : 'oblique'))}
                className="px-3 py-2 rounded-lg bg-[#07101f]/90 border border-slate-700/70 text-[11px] font-semibold text-cyan-300 cursor-pointer"
              >
                View: {view}
              </button>
            </div>

            <div className="absolute bottom-4 left-4 w-72 p-3 rounded-xl bg-[#07101f]/92 border border-slate-700/70 pointer-events-none">
              <p className="text-[11px] font-semibold text-slate-100">{overlay.legendTitle}</p>
              <div className="mt-2 h-2 rounded-full" style={{ background: overlay.gradient }} />
              <div className="mt-1.5 flex justify-between text-[10px] text-slate-400">
                <span>{overlay.left}</span>
                <span>{overlay.right}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-300">
                <span><span className="text-amber-300">- -</span> Buffer</span>
                <span><span className="text-white">—</span> Boundary</span>
                <span><span className="text-rose-400">■</span> Suspected structure</span>
                <span><span className="text-white">●</span> MPCB sample point</span>
              </div>
              <p className="mt-2 text-[10px] leading-snug text-slate-500">
                Hover the water to read its depth. Thin lines = equal-depth contours. Heights exaggerated, not to scale.
              </p>
            </div>

            <p className="absolute bottom-4 right-4 text-[10px] text-slate-500 pointer-events-none">
              Vertical exaggeration ×[n] · not to scale
            </p>
          </section>

          {/* right panel */}
          <section className="w-80 shrink-0 flex flex-col gap-3 min-h-0 overflow-y-auto pr-1 [scrollbar-width:thin] [scrollbar-color:rgba(34,211,238,0.35)_transparent]">
            <div className="grid grid-cols-2 gap-3">
              {statCards.map((c) => (
                <div key={c.label} className="p-3 rounded-2xl bg-[#07101f] border border-slate-800">
                  <p className="text-[11px] text-slate-400">{c.label}</p>
                  <p className="font-display text-xl font-bold text-white mt-1 leading-tight">
                    {c.sample && <span className="block text-[11px] font-normal text-slate-500">[sample]</span>}
                    {c.value}
                  </p>
                  {c.sub && <p className="text-[10px] text-slate-500 mt-1">{c.sub}</p>}
                </div>
              ))}
            </div>

            <CrossSection terrain={terrain} level={level} />
            <StorageTrend lakeId={lake.id} />

            <p className="p-4 rounded-2xl bg-[#07101f] border border-slate-800 text-xs leading-relaxed text-slate-400">
              SAR area → area-elevation-capacity curve → level and storage. Wind-roughened water can
              read as land; compare VV / VH across dates.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}