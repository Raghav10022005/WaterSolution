import { X } from 'lucide-react';
import ReportList from '../../components/ReportList';

export default function DetailDrawer({ drawerData, onClose }) {
  if (!drawerData) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex justify-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-[#030b16] border-l border-cyan-400/20 p-8 sm:p-10 flex flex-col justify-between shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-[0.28em] text-cyan-300">
              {drawerData.index}
            </span>
            <button
              onClick={onClose}
              className="p-2 rounded-full bg-white/[0.05] hover:bg-white/10 text-slate-300 transition cursor-pointer"
              aria-label="Close panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <h3 className="font-editorial text-4xl text-white mt-8 leading-tight">
            {drawerData.title}
          </h3>
          <p className="text-xs uppercase tracking-[0.2em] text-emerald-300/90 mt-2">
            {drawerData.subtitle}
          </p>

          <div className="h-[1px] w-full bg-white/10 my-7" />

          <p className="text-sm text-slate-300 leading-7 font-light">
            {drawerData.body}
          </p>

          {drawerData.reports && <ReportList reports={drawerData.reports} />}
        </div>

        <button
          onClick={onClose}
          className="w-full py-3 rounded-full bg-cyan-400 hover:bg-cyan-300 text-[#02060c] text-xs font-bold uppercase tracking-[0.2em] transition cursor-pointer"
        >
          Back to Overview
        </button>
      </div>
    </div>
  );
}