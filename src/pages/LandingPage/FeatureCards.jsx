import { ArrowUpRight } from 'lucide-react';
import { MODULES } from './constants';

export default function FeatureCards({ onOpenMap, setDrawerData }) {
  const handleCardMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <main className="relative z-10 max-w-7xl w-full mx-auto px-6 sm:px-10 py-24">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-14">
        <div>
          <p className="text-[11px] uppercase tracking-[0.28em] text-cyan-300/80">
            04 / Command Modules
          </p>
          <h2 className="font-editorial text-4xl sm:text-5xl text-white mt-2">
            Intelligence in <span className="italic text-cyan-200">motion.</span>
          </h2>
        </div>
        <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
          Select any module below to inspect the live W1 satellite workflow for
          MPCB, WRD, BMC, PMC &amp; NMC.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <button
              key={mod.id}
              onMouseMove={handleCardMove}
              onClick={() => {
                if (mod.id === 'select' && onOpenMap) {
                  onOpenMap();
                } else {
                  setDrawerData({
                    index: `${mod.num} / ${mod.tag}`,
                    title: mod.title,
                    subtitle: mod.metric,
                    body: mod.details,
                  });
                }
              }}
              className="morpho-card rounded-3xl p-7 text-left flex flex-col justify-between min-h-[290px] group cursor-pointer"
            >
              <div>
                <div className="flex items-start justify-between">
                  <span className="font-editorial text-4xl italic text-white/25 group-hover:text-cyan-300/70 transition">
                    {mod.num}
                  </span>
                  <div className="p-2.5 rounded-full bg-white/[0.04] border border-white/10 group-hover:border-cyan-400/40 transition">
                    <Icon className={`w-4 h-4 ${mod.glow}`} />
                  </div>
                </div>

                <p className="mt-7 text-[10px] uppercase tracking-[0.22em] text-slate-400">
                  {mod.tag}
                </p>
                <h3 className="font-display text-xl font-semibold text-white mt-1.5 tracking-tight">
                  {mod.title}
                </h3>
                <p className="mt-2.5 text-xs text-slate-300/75 leading-relaxed">
                  {mod.summary}
                </p>
              </div>

              <div className="mt-8 pt-4 border-t border-white/[0.07] flex items-center justify-between text-[11px] font-medium">
                <span className="text-cyan-200/80">{mod.metric}</span>
                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-cyan-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
              </div>
            </button>
          );
        })}
      </div>
    </main>
  );
}