import { ArrowDown } from 'lucide-react';
import EarthAnimation from './EarthAnimation';
import { clamp, fadeBand } from './helpers';

export default function HeroSection({ progress, setProgress, scrollTrackRef }) {
  const ch1Alpha = fadeBand(progress, -0.05, 0.34, 0.08);
  const ch2Alpha = fadeBand(progress, 0.31, 0.69, 0.09);
  const ch3Alpha = clamp((progress - 0.66) / 0.12, 0, 1);

  return (
    <section ref={scrollTrackRef} className="relative h-[320vh] w-full">
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <EarthAnimation scrollTrackRef={scrollTrackRef} setProgress={setProgress} />
        <div className="noise-overlay absolute inset-0 pointer-events-none opacity-30" />

        <div className="relative z-10 h-full w-full flex items-center justify-center px-6 pointer-events-none">
          {/* CHAPTER 1 */}
          <div
            style={{
              opacity: ch1Alpha,
              transform: `translate3d(0, ${(0.15 - progress) * 90}px, 0) scale(${0.95 + progress * 0.15})`,
            }}
            className="absolute bottom-20 left-1/2 -translate-x-1/2 text-center w-full max-w-2xl px-4"
          >
            <p className="text-[11px] uppercase tracking-[0.34em] text-cyan-300 mb-2">
              01 — Earth &amp; Sentinel Orbit
            </p>
            <h2 className="font-editorial text-3xl sm:text-5xl text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)]">
              Global eyes watching <span className="italic text-emerald-300">every drop.</span>
            </h2>
          </div>

          {/* CHAPTER 2 */}
          <div
            style={{
              opacity: ch2Alpha,
              transform: `translate3d(0, ${(0.5 - progress) * 90}px, 0)`,
            }}
            className="absolute bottom-20 left-1/2 -translate-x-1/2 text-center w-full max-w-2xl px-4"
          >
            <p className="text-[11px] uppercase tracking-[0.34em] text-emerald-300 mb-2">
              02 — India Monitoring Grid
            </p>
            <h2 className="font-editorial text-3xl sm:text-5xl text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)]">
              Zoomed into <span className="italic text-cyan-300">Maharashtra basins.</span>
            </h2>
          </div>

          {/* CHAPTER 3 */}
          <div
            style={{
              opacity: ch3Alpha,
              transform: `translate3d(0, ${(1 - ch3Alpha) * 32}px, 0) scale(${0.94 + ch3Alpha * 0.06})`,
            }}
            className="absolute max-w-4xl text-center flex flex-col items-center"
          >
            <img
              src="/pravaah-logo.png"
              alt="Pravaah.ai Logo"
              className="w-20 h-20 rounded-2xl object-cover ring-1 ring-cyan-300/50 shadow-[0_0_40px_rgba(34,211,238,0.35)] mb-6"
            />
            <p className="text-[11px] uppercase tracking-[0.36em] text-cyan-300/90 mb-3">
              03 — Water-Body Intelligence (W1)
            </p>
            <h1 className="font-display text-5xl sm:text-7xl md:text-8xl font-bold tracking-tight text-white drop-shadow-[0_12px_40px_rgba(0,0,0,0.85)]">
              Pravaah<span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-emerald-400">.ai</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm sm:text-lg font-light text-slate-200/90 leading-relaxed">
              Satellite monitoring of water quality, shorelines, and water spread for early warning &amp; rapid field action.
            </p>
          </div>
        </div>

        <div
          style={{ opacity: clamp(1 - progress * 6, 0, 1) }}
          className="absolute bottom-7 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 text-[10px] uppercase tracking-[0.3em] text-slate-300 pointer-events-none"
        >
          <span>Scroll to Explore</span>
          <ArrowDown className="w-4 h-4 text-cyan-300 animate-slow-float" />
        </div>

        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#010409] to-transparent pointer-events-none" />
      </div>
    </section>
  );
}