import { useId } from 'react';

/**
 * Small, reusable PDF file icon: rose-red page, folded corner, text lines and a "PDF" badge.
 * Props: size (px, default 32), className
 */
export default function PdfIcon({ size = 32, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const h = Math.round((size * 44) / 36);

  return (
    <svg
      width={size}
      height={h}
      viewBox="0 0 36 44"
      fill="none"
      className={`shrink-0 drop-shadow-[0_4px_10px_rgba(244,63,94,0.35)] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`pg-${uid}`} x1="4" y1="2" x2="32" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fb7185" />
          <stop offset="0.55" stopColor="#e11d48" />
          <stop offset="1" stopColor="#9f1239" />
        </linearGradient>
        <linearGradient id={`fd-${uid}`} x1="23" y1="2" x2="33" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffe4e6" />
          <stop offset="1" stopColor="#fda4af" />
        </linearGradient>
        <linearGradient id={`sh-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* page */}
      <path
        d="M8 2 H23 L33 12 V37 A5 5 0 0 1 28 42 H8 A5 5 0 0 1 3 37 V7 A5 5 0 0 1 8 2 Z"
        fill={`url(#pg-${uid})`}
      />
      {/* soft top highlight */}
      <path
        d="M8 2 H23 L33 12 V20 H3 V7 A5 5 0 0 1 8 2 Z"
        fill={`url(#sh-${uid})`}
      />
      {/* folded corner */}
      <path d="M23 2 V9 A3 3 0 0 0 26 12 H33 Z" fill={`url(#fd-${uid})`} />
      <path d="M23 2 V9 A3 3 0 0 0 26 12 H33" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="0.6" />

      {/* text lines */}
      <rect x="8" y="16" width="14" height="1.8" rx="0.9" fill="#fff" fillOpacity="0.6" />
      <rect x="8" y="20.5" width="19" height="1.8" rx="0.9" fill="#fff" fillOpacity="0.4" />

      {/* PDF badge */}
      <rect x="6.5" y="27" width="23" height="10" rx="2.6" fill="#ffffff" />
      <text
        x="18"
        y="34.6"
        textAnchor="middle"
        fontSize="7.4"
        fontWeight="800"
        letterSpacing="0.6"
        fill="#be123c"
        fontFamily="Inter, system-ui, sans-serif"
      >
        PDF
      </text>
    </svg>
  );
}