import { forwardRef, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, FileText, Minus, Plus, RotateCcw, RotateCw, Navigation } from 'lucide-react';
import LakePageSidebar from '../components/LakePageSidebar';
import LayerToggles from '../components/LayerToggles';
import LakeScene3D from '../components/LakeScene3D';
import { CrossSection } from '../components/LakeCharts3D';
import { makeTerrain, lakeStats, M_PER_UNIT, TERRACES } from '../utils/terrain3d';
import { CURRENT_YEAR, PAST_YEARS, getYearData } from '../data/yearlyData';

const OVERLAYS = [
  {
    id: 'water',
    tab: 'Water',
    legendTitle: 'Water colour shows depth',
    left: 'Shallow',
    right: 'Deep',
    gradient: 'linear-gradient(90deg, #29a3c2 0%, #1d6fa0 45%, #0b2a63 100%)',
  },
  {
    id: 'ndci',
    tab: 'NDCI · algae',
    legendTitle: 'NDCI · algae intensity',
    left: 'Clear',
    right: 'Bloom',
    gradient: 'linear-gradient(90deg, #1d4ed8 0%, #22c55e 55%, #facc15 100%)',
  },
  {
    id: 'ndti',
    tab: 'NDTI · turbidity',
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

const MIN_STEP = -(TERRACES - 1);
const MAX_STEP = 2;
const clampStep = (s) => Math.min(MAX_STEP, Math.max(MIN_STEP, s));

const levelLabel = (step, layerH) => {
  if (step === 0) return 'FRL';
  const m = Math.abs(step * layerH * M_PER_UNIT).toFixed(1);
  return `FRL ${step < 0 ? '−' : '+'}${m} m`;
};

const signed = (n, digits = 0) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${Math.abs(n).toFixed(digits)}`;

const iconBtn = 'w-10 h-10 flex items-center justify-center text-slate-100 hover:bg-slate-700/50 cursor-pointer';

/* One 3D view with its year label on top */
const YearPane = forwardRef(function YearPane(
  { header, accent, grow, terrain, mode, level, layers, view, ndci },
  ref
) {
  const [probe, setProbe] = useState(null);
  return (
    <section
      className={`relative basis-0 min-w-0 min-h-0 rounded-2xl overflow-hidden border ${accent}`}
      style={{ flexGrow: grow, background: 'radial-gradient(ellipse at 50% 45%, #0f2a52 0%, #081633 55%, #050d20 100%)' }}
    >
      <LakeScene3D
        ref={ref}
        terrain={terrain}
        mode={mode}
        level={level}
        layers={layers}
        view={view}
        ndci={ndci}
        onProbe={setProbe}
      />
      <div className="absolute top-4 left-4 z-10">{header}</div>
      {probe && (
        <div
          className="absolute z-10 pointer-events-none px-2.5 py-1.5 rounded-lg bg-[#07101f]/95 border border-cyan-300/50 text-[11px] text-cyan-100"
          style={{ left: probe.x + 14, top: probe.y + 14 }}
        >
          Depth <span className="font-bold text-white">{probe.depthM.toFixed(1)} m</span>
          <span className="text-slate-400"> · [sample]</span>
        </div>
      )}
    </section>
  );
});

export default function CompareView({
  lake,
  onSelectLake,
  onBack,
  onBackToLake,
  onReport,
  onResetToIndia,
  locationImport,
}) {
  const [mode, setMode] = useState('water');
  const [shift, setShift] = useState(0); // +/- buttons move both years together
  const [pastYear, setPastYear] = useState(PAST_YEARS[0]);
  const [layers, setLayers] = useState({ boundary: true, structures: true, samples: true, cutaway: false });
  const [view, setView] = useState('oblique');
  const [split, setSplit] = useState(50); // width of the past-year view, in %
  const [resizing, setResizing] = useState(false);
  const panesRef = useRef(null);

  const moveSplit = (percent) => setSplit(Math.min(80, Math.max(20, percent)));
  const dragSplit = (e) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const box = panesRef.current.getBoundingClientRect();
    moveSplit(((e.clientX - box.left) / box.width) * 100);
  };

  const nowRef = useRef(null);
  const pastRef = useRef(null);
  // camera buttons drive both views, so they stay comparable
  const both = (action) => [nowRef, pastRef].forEach((r) => r.current && action(r.current));

  const terrain = useMemo(() => makeTerrain(lake.id), [lake.id]);
  const now = getYearData(lake, CURRENT_YEAR);
  const past = getYearData(lake, pastYear);

  const nowLevel = clampStep(now.levelStep + shift) * terrain.terraceH;
  const pastLevel = clampStep(past.levelStep + shift) * terrain.terraceH;
  const nowStats = useMemo(() => lakeStats(terrain, nowLevel), [terrain, nowLevel]);
  const pastStats = useMemo(() => lakeStats(terrain, pastLevel), [terrain, pastLevel]);
  const overlay = OVERLAYS.find((o) => o.id === mode) || OVERLAYS[0];

  const rows = [
    {
      label: 'Water level',
      past: levelLabel(clampStep(past.levelStep + shift), terrain.terraceH),
      now: levelLabel(clampStep(now.levelStep + shift), terrain.terraceH),
      change: `${signed((nowLevel - pastLevel) * M_PER_UNIT, 1)} m`,
    },
    {
      label: 'Spread area',
      past: `${pastStats.areaPct}%`,
      now: `${nowStats.areaPct}%`,
      change: `${signed(nowStats.areaPct - pastStats.areaPct)} pts`,
    },
    {
      label: 'Est. storage',
      past: `${pastStats.storagePct}%`,
      now: `${nowStats.storagePct}%`,
      change: `${signed(nowStats.storagePct - pastStats.storagePct)} pts`,
    },
    {
      label: 'Max depth',
      past: `${pastStats.maxDepthM.toFixed(1)} m`,
      now: `${nowStats.maxDepthM.toFixed(1)} m`,
      change: `${signed(nowStats.maxDepthM - pastStats.maxDepthM, 1)} m`,
    },
    {
      label: 'NDCI mean',
      past: past.ndci.toFixed(2),
      now: now.ndci.toFixed(2),
      change: signed(now.ndci - past.ndci, 2),
    },
  ];

  const sceneProps = { terrain, mode, layers, view };

  return (
    <div className="h-screen w-full flex bg-[#050b17] text-slate-100 overflow-hidden">
      {/* left sidebar: no onViewModeChange, so the 2D / 3D buttons are hidden */}
      <LakePageSidebar
        lake={lake}
        onSelectLake={onSelectLake}
        onBack={onBack}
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
          <button
            onClick={onBackToLake}
            className="inline-flex items-center gap-1.5 text-xs text-cyan-300 hover:text-cyan-200 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to lake
          </button>
          <h2 className="font-display text-2xl font-bold text-white">{lake.name} · Compare</h2>
          <p className="text-xs text-slate-400 mt-1">
            Terrain: DEM [source] · Bathymetry: [survey year] · Water level from SAR area +
            area-elevation-capacity curve · {pastYear} vs {CURRENT_YEAR}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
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

            <span className="text-xs text-slate-400">Water level</span>
            <button
              onClick={() => setShift((s) => Math.max(MIN_STEP, s - 1))}
              disabled={shift <= MIN_STEP}
              className="w-9 h-9 rounded-lg bg-slate-900/80 border border-slate-700 flex items-center justify-center hover:border-cyan-500/50 disabled:opacity-40 cursor-pointer"
              aria-label="Lower water level"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="min-w-24 text-center text-sm font-display font-bold text-cyan-200 px-2">
              {shift === 0 ? 'Recorded' : `${signed(shift * terrain.terraceH * M_PER_UNIT, 1)} m`}
            </span>
            <button
              onClick={() => setShift((s) => Math.min(MAX_STEP, s + 1))}
              disabled={shift >= MAX_STEP}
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
          {/* two 3D views */}
          <div className="flex-1 min-w-0 flex flex-col gap-3">
            <div ref={panesRef} className={`flex-1 min-h-0 flex ${resizing ? 'select-none cursor-col-resize' : ''}`}>
              <YearPane
                ref={pastRef}
                grow={split}
                {...sceneProps}
                level={pastLevel}
                ndci={past.ndci}
                accent="border-amber-400/40"
                header={
                  <label className="relative block">
                    <span className="sr-only">Year to compare</span>
                    <select
                      value={pastYear}
                      onChange={(e) => setPastYear(Number(e.target.value))}
                      className="appearance-none pl-3 pr-9 py-2 rounded-lg bg-[#07101f]/95 border border-amber-400/50 text-sm font-bold text-amber-300 cursor-pointer focus:outline-none [color-scheme:dark]"
                    >
                      {PAST_YEARS.map((y) => (
                        <option key={y} value={y}>
                          Year {y}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-300" />
                  </label>
                }
              />
              {/* drag to give one view more space, double-click for 50 / 50 */}
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize the two views"
                aria-valuenow={Math.round(split)}
                aria-valuemin={20}
                aria-valuemax={80}
                tabIndex={0}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setResizing(true);
                }}
                onPointerMove={dragSplit}
                onLostPointerCapture={() => setResizing(false)}
                onDoubleClick={() => setSplit(50)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') moveSplit(split - 5);
                  if (e.key === 'ArrowRight') moveSplit(split + 5);
                }}
                className="group shrink-0 w-4 flex items-center justify-center cursor-col-resize touch-none focus:outline-none"
              >
                <span
                  className={`w-1 h-16 rounded-full transition-colors group-hover:bg-cyan-400 group-focus-visible:bg-cyan-400 ${
                    resizing ? 'bg-cyan-400' : 'bg-slate-600'
                  }`}
                />
              </div>
              <YearPane
                ref={nowRef}
                grow={100 - split}
                {...sceneProps}
                level={nowLevel}
                ndci={now.ndci}
                accent="border-cyan-400/40"
                header={
                  <span className="block px-3 py-2 rounded-lg bg-[#07101f]/95 border border-cyan-400/50 text-sm font-bold text-cyan-200">
                    Current · {CURRENT_YEAR}
                  </span>
                }
              />
            </div>

            {/* shared legend + camera controls */}
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-[#07101f] border border-slate-800">
              <div className="w-64">
                <p className="text-[11px] font-semibold text-slate-100">{overlay.legendTitle}</p>
                <div className="mt-1.5 h-2 rounded-full" style={{ background: overlay.gradient }} />
                <div className="mt-1 flex justify-between text-[10px] text-slate-400">
                  <span>{overlay.left}</span>
                  <span>{overlay.right}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex rounded-xl overflow-hidden border border-slate-700/70 divide-x divide-slate-700/70">
                  <button className={iconBtn} onClick={() => both((s) => s.rotate(-30))} aria-label="Rotate left">
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button className={iconBtn} onClick={() => both((s) => s.rotate(30))} aria-label="Rotate right">
                    <RotateCw className="w-4 h-4" />
                  </button>
                  <button className={iconBtn} onClick={() => both((s) => s.zoom(0.8))} aria-label="Zoom in">
                    <Plus className="w-4 h-4" />
                  </button>
                  <button className={iconBtn} onClick={() => both((s) => s.zoom(1.25))} aria-label="Zoom out">
                    <Minus className="w-4 h-4" />
                  </button>
                  <button className={iconBtn} onClick={() => both((s) => s.reset())} aria-label="Reset both views">
                    <Navigation className="w-4 h-4 text-rose-400" />
                  </button>
                </div>
                <button
                  onClick={() => setView((v) => (v === 'oblique' ? 'top' : 'oblique'))}
                  className="h-10 px-3 rounded-lg border border-slate-700/70 text-[11px] font-semibold text-cyan-300 cursor-pointer"
                >
                  View: {view}
                </button>
              </div>
            </div>
          </div>

          {/* right sidebar */}
          <aside className="w-80 shrink-0 flex flex-col gap-3 min-h-0 overflow-y-auto pr-1 [scrollbar-width:thin] [scrollbar-color:rgba(34,211,238,0.35)_transparent]">
            <div className="p-4 rounded-2xl bg-[#07101f] border border-slate-800">
              <p className="text-[10px] uppercase tracking-widest text-slate-400">Comparison · [sample]</p>
              <table className="mt-3 w-full text-xs">
                <thead>
                  <tr className="text-left">
                    <th className="pb-2 font-normal text-slate-500">Measure</th>
                    <th className="pb-2 font-semibold text-amber-300">{pastYear}</th>
                    <th className="pb-2 font-semibold text-cyan-200">{CURRENT_YEAR}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.label} className="border-t border-slate-800 align-top">
                      <td className="py-2 pr-2 text-slate-400">{r.label}</td>
                      <td className="py-2 pr-2 text-slate-200">{r.past}</td>
                      <td className="py-2">
                        <span className="block font-bold text-white">{r.now}</span>
                        <span className="text-[10px] text-slate-500">{r.change}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-xs font-semibold text-amber-300">{pastYear}</p>
            <CrossSection terrain={terrain} level={pastLevel} />
            <p className="text-xs font-semibold text-cyan-200">{CURRENT_YEAR}</p>
            <CrossSection terrain={terrain} level={nowLevel} />
          </aside>
        </div>
      </main>
    </div>
  );    
}