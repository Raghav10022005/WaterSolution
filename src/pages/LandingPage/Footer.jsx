const columns = [
  { title: "Data Sources", items: ["Sentinel-2 Multispectral", "Sentinel-1 SAR", "Dynamic World"] },
  { title: "Water Indices", items: ["NDWI · Water extent", "NDCI · Chlorophyll", "NDTI · Turbidity"] },
  { title: "Coverage", items: ["BMC", "PMC", "NMC"] },
];

export default function Footer() {
  return (
    <footer className="relative mt-auto text-slate-400">
      {/* Wave edge: separates the footer from the page */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 90"
        preserveAspectRatio="none"
        className="block w-full h-12 sm:h-20 -mb-px"
      >
        <path
          d="M0 48 C240 4 480 4 720 40 S1200 82 1440 34 V90 H0 Z"
          fill="#22d3ee"
          fillOpacity="0.08"
        />
        <path
          d="M0 66 C260 30 500 34 760 60 S1220 86 1440 52 V90 H0 Z"
          fill="#071a26"
        />
        <path
          d="M0 66 C260 30 500 34 760 60 S1220 86 1440 52"
          fill="none"
          stroke="#5eead4"
          strokeOpacity="0.55"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <div className="relative bg-gradient-to-b from-[#071a26] to-[#030b12] px-6 sm:px-10">

        <div className="relative mx-auto max-w-[1200px]">
          <div className="grid gap-10 py-12 sm:grid-cols-3 lg:grid-cols-[2fr_1fr_1fr_1fr]">
            <div className="sm:col-span-3 lg:col-span-1">
              <p className="text-2xl font-bold tracking-tight text-white">
                Pravaah<span className="text-teal-300">.ai</span>
              </p>
              <p className="mt-3 max-w-xs text-sm leading-relaxed">
                Water-body intelligence from space. Tracking lakes and reservoirs, one satellite pass at a time.
              </p>
              <span className="mt-5 inline-block rounded-full border border-teal-300/25 bg-teal-300/5 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-teal-200">
                Weekly data update
              </span>
            </div>

            {columns.map((column) => (
              <div key={column.title}>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-teal-300">
                  {column.title}
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm">
                  {column.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 py-6 text-[11px] uppercase tracking-[0.14em] text-slate-500 text-center sm:flex-row sm:text-left">
            <span>© 2026 Pravaah.ai — Water-Body Intelligence (W1)</span>
            <span>Sentinel-2 MS • Sentinel-1 SAR • Dynamic World</span>
          </div>
        </div>
      </div>
    </footer>
  );
}