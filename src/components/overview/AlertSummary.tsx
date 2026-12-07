import { ArrowRight } from 'lucide-react';

interface AlertSummaryProps {
  faultCount: number;
  simDueCount: number;
  offlineCount: number;
  simWarningDays: number;
  lastUpdatedIso: string;
  onReviewAlerts: () => void;
  onFilterFaults: () => void;
  onFilterSimDue: () => void;
  onFilterOffline: () => void;
}

export function AlertSummary({
  faultCount,
  simDueCount,
  offlineCount,
  simWarningDays,
  onReviewAlerts,
  onFilterFaults,
  onFilterSimDue,
  onFilterOffline,
}: AlertSummaryProps) {
  return (
    <section className="nmc-panel rounded-xl px-4 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px]">
        <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-500">
          Attention
        </span>

        <button
          type="button"
          onClick={onFilterFaults}
          className="inline-flex items-center gap-2 text-white hover:text-[#F87171] transition-colors cursor-pointer"
        >
          <span className="w-2 h-2 rounded-full bg-[#EF4444] shadow-[0_0_8px_#EF4444]" />
          <span className="font-semibold tabular-nums">{faultCount}</span>
          <span className="text-slate-400">active {faultCount === 1 ? 'fault' : 'faults'}</span>
        </button>

        <span className="hidden sm:inline text-white/10">|</span>

        <button
          type="button"
          onClick={onFilterSimDue}
          className="inline-flex items-center gap-2 text-white hover:text-[#FBBF24] transition-colors cursor-pointer"
        >
          <span className="w-2 h-2 rounded-full bg-[#F59E0B] shadow-[0_0_8px_#F59E0B]" />
          <span className="font-semibold tabular-nums">{simDueCount}</span>
          <span className="text-slate-400">SIMs due within {simWarningDays}d</span>
        </button>

        <span className="hidden sm:inline text-white/10">|</span>

        <button
          type="button"
          onClick={onFilterOffline}
          className="inline-flex items-center gap-2 text-white hover:text-slate-200 transition-colors cursor-pointer"
        >
          <span className="w-2 h-2 rounded-full bg-[#64748B]" />
          <span className="font-semibold tabular-nums">{offlineCount}</span>
          <span className="text-slate-400">offline &gt;10m</span>
        </button>
      </div>

      <button
        type="button"
        onClick={onReviewAlerts}
        className="inline-flex items-center gap-1 text-xs font-medium text-[#60A5FA] hover:text-white transition-colors cursor-pointer self-start md:self-auto shrink-0"
      >
        <span>Review alerts</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </section>
  );
}
