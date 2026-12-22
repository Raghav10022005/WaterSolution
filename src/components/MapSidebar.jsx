import { useRef } from 'react';
import { ArrowLeft, MapPin, RotateCcw, ChevronDown, Upload, X } from 'lucide-react';
import { IMPORT_COLOR, MAX_IMPORT_POINTS } from '../utils/locationImport';

const selectClass =
  'w-full appearance-none rounded-xl bg-slate-900/70 border border-slate-700/80 hover:border-cyan-500/40 focus:border-cyan-400/70 focus:outline-none px-3 py-2.5 pr-9 text-sm text-slate-100 cursor-pointer transition [color-scheme:dark]';

/**
 * Reusable sidebar: State / City filters, JSON import, scrollable location list.
 * Fully controlled - it keeps no data of its own; everything arrives via props.
 *
 * Props
 *  onBack          () => void
 *  states          string[]                 options for the State dropdown
 *  stateValue      string
 *  onStateChange   (value) => void
 *  cityOptions     { value, label }[]       options for the City dropdown
 *  cityValue       string
 *  onCityChange    (value) => void
 *  lakes           water bodies to list (already filtered)
 *  selectedId      id of the highlighted water body
 *  onSelectLake    (lake) => void
 *  onHoverLake     (lake) => void           optional (e.g. tile preloading)
 *  importedPoints  { id, name, lat, lng }[]
 *  importInfo      { fileName, skipped, truncated } | null
 *  importError     string
 *  onImportFile    (file: File) => void
 *  onClearImport   () => void
 *  onSelectPoint   (point) => void
 *  onReset         () => void                 optional - hides the Reset button when omitted
 *
 * Optional extras
 *  backLabel         text of the back link (default 'Back to Overview')
 *  subtitle          small text under the logo (default '2D Satellite Map')
 *  viewMode          '2d' | '3d'                 highlights the active toggle button
 *  onViewModeChange  (mode) => void              shows the 2D map / 3D view toggle
 *  children          extra content shown under the list (e.g. a Layers section)
 */
export default function MapSidebar({
  onBack,
  states = [],
  stateValue,
  onStateChange,
  cityOptions = [],
  cityValue,
  onCityChange,
  lakes = [],
  selectedId,
  onSelectLake,
  onHoverLake,
  importedPoints = [],
  importInfo = null,
  importError = '',
  onImportFile,
  onClearImport,
  onSelectPoint,
  onReset,
  backLabel = 'Back to Overview',
  subtitle = '2D Satellite Map',
  viewMode = '2d',
  onViewModeChange,
  children,
}) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow re-selecting the same file
    if (file) onImportFile?.(file);
  };

  return (
  <aside className="w-72 shrink-0 bg-[#051225] border-r border-slate-800/80 flex flex-col p-5 min-h-0">
    <div className="shrink-0">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs text-cyan-300 hover:text-cyan-200 mb-5 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        {backLabel}
      </button>

      <div className="flex items-center gap-3 mb-5">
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
            {subtitle}
          </p>
        </div>
      </div>

      {onViewModeChange && (
        <div className="shrink-0 grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-900/80 border border-slate-800 mb-4">
          {[
            { id: '2d', label: '2D map', tip: 'Flat map with analysis layers' },
            { id: '3d', label: '3D view', tip: 'Lake depth and water level' },
          ].map((m) => (
            <div key={m.id} className="group relative">
              <button
                onClick={() => onViewModeChange(m.id)}
                aria-describedby={`tip-${m.id}`}
                className={`w-full py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  viewMode === m.id ? 'bg-cyan-700/60 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {m.label}
              </button>
              {/* shown on hover */}
              <span id={`tip-${m.id}`} role="tooltip" className="pointer-events-none absolute z-50 rounded-lg border border-cyan-400/60 bg-[#0a2a3d] px-3 py-1.5 text-center text-[11px] font-medium leading-snug text-cyan-100 shadow-[0_0_12px_rgba(34,211,238,0.25)] opacity-0 transition-opacity group-hover:opacity-100 group-has-[:focus-visible]:opacity-100 top-full left-1/2 -translate-x-1/2 mt-3 w-32">
                <span aria-hidden="true" className="absolute -top-[5px] left-1/2 -ml-1 w-2 h-2 rotate-45 border-l border-t border-cyan-400/60 bg-[#0a2a3d]" />
                {m.tip}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* State */}
      <label className="block text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-1.5">
        State
      </label>
      <div className="relative mb-3">
        <select
          value={stateValue}
          onChange={(e) => onStateChange(e.target.value)}
          className={selectClass}
        >
          {states.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
      </div>

      {/* City */}
      <label className="block text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-1.5">
        City
      </label>
      <div className="relative mb-5">
        <select
          value={cityValue}
          onChange={(e) => onCityChange(e.target.value)}
          className={selectClass}
        >
          {cityOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
      </div>

      {/* JSON import */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.geojson,application/json"
        onChange={handleFileChange}
        className="hidden"
      />
      <button
        onClick={() => fileInputRef.current?.click()}
        className="w-full mb-2 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-dashed border-violet-400/50 bg-violet-500/10 hover:bg-violet-500/20 text-xs font-semibold text-violet-200 transition cursor-pointer"
      >
        <Upload className="w-3.5 h-3.5" />
        Import JSON (Latitude / Longitude)
      </button>
      {importError && (
        <p className="mb-2 text-[11px] text-rose-300 leading-snug">{importError}</p>
      )}
      {importInfo && (
        <div className="mb-3 flex items-center justify-between gap-2 rounded-lg bg-violet-500/10 border border-violet-400/30 px-2.5 py-1.5">
          <div className="min-w-0">
            <p className="text-[11px] text-violet-100 truncate">{importInfo.fileName}</p>
            <p className="text-[10px] text-violet-300/80">
              {importedPoints.length} point{importedPoints.length === 1 ? '' : 's'} loaded
              {importInfo.skipped > 0 && ` · ${importInfo.skipped} skipped`}
              {importInfo.truncated && ` · first ${MAX_IMPORT_POINTS} shown`}
            </p>
          </div>
          <button
            onClick={onClearImport}
            title="Remove imported points"
            className="shrink-0 p-1 rounded-md hover:bg-violet-400/20 text-violet-200 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="flex items-center justify-between mb-2.5">
        <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
          {importedPoints.length > 0 ? 'Locations' : 'Water Bodies'}
        </p>
        <span className="text-[10px] font-mono text-cyan-300/80">
          {lakes.length + importedPoints.length}
        </span>
      </div>
    </div>

    {/* Scrollable water-body list */}
    <div
      className="flex-1 min-h-0 overflow-y-auto pr-1.5 space-y-2
        [scrollbar-width:thin] [scrollbar-color:rgba(34,211,238,0.45)_transparent]
        [&::-webkit-scrollbar]:w-1.5
        [&::-webkit-scrollbar-track]:bg-transparent
        [&::-webkit-scrollbar-thumb]:rounded-full
        [&::-webkit-scrollbar-thumb]:bg-cyan-400/40
        hover:[&::-webkit-scrollbar-thumb]:bg-cyan-400/70"
    >
      {importedPoints.length > 0 && (
        <>
          <p className="text-[10px] uppercase tracking-wider text-violet-300/90 font-semibold pt-1">
            Imported Locations
          </p>
          {importedPoints.slice(0, 200).map((pt) => (
            <button
              key={pt.id}
              onClick={() => onSelectPoint(pt)}
              className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                  selectedId === pt.id
                    ? 'bg-violet-500/15 border-violet-400/70 text-white'
                    : 'bg-slate-900/60 border-violet-500/30 hover:border-violet-400/60 text-slate-300'
                }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold truncate">{pt.name}</span>
                <span
                  className="shrink-0 w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: IMPORT_COLOR }}
                />
              </div>
              <div className="mt-1 text-[11px] text-slate-400 font-mono">
                {pt.lat.toFixed(4)}, {pt.lng.toFixed(4)}
              </div>
            </button>
          ))}
          {importedPoints.length > 200 && (
            <p className="text-[10px] text-slate-500 text-center">
              +{importedPoints.length - 200} more on the map
            </p>
          )}
          <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold pt-1">
            Water Bodies
          </p>
        </>
      )}
      {lakes.length === 0 && (
        <p className="text-xs text-slate-500 py-4 text-center">
          No water bodies for this selection.
        </p>
      )}
      {lakes.map((lake) => {
        const isSelected = selectedId === lake.id;
        return (
          <button
            key={lake.id}
            onClick={() => onSelectLake(lake)}
            onMouseEnter={() => onHoverLake?.(lake)}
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

    {children && <div className="shrink-0 mt-3">{children}</div>}

    {onReset && (
      <button
        onClick={onReset}
        className="shrink-0 mt-4 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Reset to India View
      </button>
    )}
  </aside>
  );
}