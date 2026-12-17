import { useEffect, useState } from 'react';

const STATUS_MESSAGES = [
  'Initializing Sentinel-2 MS feed...',
  'Calibrating SAR GRD speckle filter...',
  'Locking Maharashtra water basins...',
  'Launching Pravaah.ai Console...',
];

export default function PravaahLoader({ onFinish, duration = 3200 }) {
  const [progress, setProgress] = useState(0);
  const [statusIndex, setStatusIndex] = useState(0);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const start = performance.now();

    const interval = setInterval(() => {
      const elapsed = performance.now() - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);

      const nextStatus = Math.min(
        STATUS_MESSAGES.length - 1,
        Math.floor((elapsed / duration) * STATUS_MESSAGES.length)
      );
      setStatusIndex(nextStatus);

      if (elapsed >= duration) {
        clearInterval(interval);
        setIsExiting(true);
        setTimeout(() => {
          if (onFinish) onFinish();
        }, 550); // Matches exit fade-out transition
      }
    }, 30);

    return () => clearInterval(interval);
  }, [duration, onFinish]);

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#01050b] flex flex-col items-center justify-center overflow-hidden transition-all duration-500 ease-out ${
        isExiting ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Subtle blueprint grid background */}
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #22d3ee 1px, transparent 1px), linear-gradient(to bottom, #22d3ee 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
      />

      {/* Ambient radial aurora glow */}
      <div className="absolute w-[520px] h-[520px] rounded-full bg-cyan-500/10 blur-[110px] pointer-events-none" />
      <div className="absolute w-[340px] h-[340px] rounded-full bg-emerald-500/10 blur-[90px] translate-y-12 pointer-events-none" />

      {/* Vertical laser sweep across the screen */}
      <div className="loader-scanline pointer-events-none" />

      {/* Central Orbital Radar Emblem */}
      <div className="relative w-44 h-44 flex items-center justify-center">
        {/* Outer dashed counter-rotating ring */}
        <div className="absolute inset-0 rounded-full border border-dashed border-cyan-400/35 loader-spin-reverse" />

        {/* Middle pulsing sonar ring */}
        <div className="absolute inset-3 rounded-full border border-emerald-400/30 animate-ping opacity-30" />

        {/* Fast glowing arc ring */}
        <div className="absolute inset-4 rounded-full border-2 border-transparent border-t-cyan-400 border-r-emerald-400 loader-spin-fast shadow-[0_0_25px_rgba(34,211,238,0.25)]" />

        {/* Orbiting satellite dot */}
        <div className="absolute inset-0 loader-spin-slow">
          <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-cyan-300 shadow-[0_0_16px_#22d3ee]" />
        </div>

        {/* Your Pravaah.ai logo */}
        <img
          src="/pravaah-logo.png"
          alt="Pravaah.ai"
          className="relative z-10 w-20 h-20 rounded-2xl object-cover ring-1 ring-cyan-300/60 shadow-[0_0_35px_rgba(34,211,238,0.4)]"
        />
      </div>

      {/* Project Name Reveal */}
      <div className="relative z-10 mt-8 text-center px-6">
        <p className="text-[10px] font-mono uppercase tracking-[0.42em] text-cyan-300/80 mb-2">
          Water-Body Intelligence • W1
        </p>

        <h1 className="font-display text-5xl sm:text-6xl font-bold tracking-tight text-white loader-text-glow">
          Pravaah
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-teal-300 to-emerald-400">
            .ai
          </span>
        </h1>
      </div>

      {/* Telemetry Progress Bar */}
      <div className="relative z-10 mt-9 w-64 sm:w-80">
        <div className="h-[3px] w-full bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400 rounded-full transition-all duration-75 shadow-[0_0_12px_rgba(34,211,238,0.8)]"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] font-mono">
          <span className="text-slate-300/85 truncate pr-3">
            {STATUS_MESSAGES[statusIndex]}
          </span>
          <span className="text-cyan-300 font-semibold shrink-0">
            {String(progress).padStart(2, '0')}%
          </span>
        </div>
      </div>
    </div>
  );
}
