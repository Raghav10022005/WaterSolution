import { Download } from 'lucide-react';
import PdfIcon from './PdfIcon';

const fmtDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

/**
 * "Previous reports" list with a PDF icon per row.
 * Props: reports [{ id, title, tags, date (YYYY-MM-DD), size, url? }]
 * A row with `url` opens / downloads the file; without it the row is a plain button.
 */
export default function ReportList({ reports = [], onOpen }) {
  if (reports.length === 0) return null;

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[10px] uppercase tracking-[0.26em] text-slate-400">Previous reports</p>
        <span className="text-[10px] font-mono text-rose-300/80">{reports.length}</span>
      </div>

      <ul
        className="space-y-2 max-h-[17.5rem] overflow-y-auto pr-1
          [scrollbar-width:thin] [scrollbar-color:rgba(251,113,133,0.4)_transparent]
          [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full
          [&::-webkit-scrollbar-thumb]:bg-rose-400/40"
      >
        {reports.map((r) => {
          const inner = (
            <>
              <PdfIcon size={28} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-105" />
              <span className="min-w-0 flex-1 text-left">
                <span className="block text-[13px] leading-tight text-slate-100 truncate">{r.title}</span>
                <span className="block mt-1 text-[11px] text-slate-400 truncate">
                  {fmtDate(r.date)} · {r.size} · {r.tags}
                </span>
              </span>
              <Download className="w-4 h-4 shrink-0 text-slate-500 group-hover:text-rose-300 transition" />
            </>
          );
          const cls =
            'group w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] hover:bg-white/[0.06] hover:border-rose-300/30 transition cursor-pointer';

          return (
            <li key={r.id}>
              {r.url ? (
                <a href={r.url} target="_blank" rel="noreferrer" download className={cls}>
                  {inner}
                </a>
              ) : (
                <button type="button" onClick={() => onOpen?.(r)} className={cls} title={r.title}>
                  {inner}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}