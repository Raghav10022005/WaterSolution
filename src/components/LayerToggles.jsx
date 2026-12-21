/**
 * "Layers" section: one row per layer with an On / Off switch.
 * Props: layers [{ id, label }], state { [id]: boolean }, onToggle (id) => void
 */
export default function LayerToggles({ layers, state, onToggle }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Layers</p>
      <div className="space-y-1.5">
        {layers.map((l) => {
          const on = !!state[l.id];
          return (
            <button
              key={l.id}
              onClick={() => onToggle(l.id)}
              aria-pressed={on}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-cyan-500/30 transition cursor-pointer"
            >
              <span className="text-xs text-slate-200">{l.label}</span>
              <span className={`text-xs font-bold ${on ? 'text-amber-300' : 'text-slate-500'}`}>
                {on ? 'On' : 'Off'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}