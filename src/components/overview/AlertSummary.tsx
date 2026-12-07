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
    <section className="bg-white border border-[#E6EAF0] rounded-xl px-4 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px]">
        <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8492A6]">
          Attention
        </span>

        <button
          type="button"
          onClick={onFilterFaults}
          className="inline-flex items-center gap-2 text-[#101B2D] hover:text-[#EF4444] transition-colors cursor-pointer"
        >
          <span className="w-2 h-2 rounded-full bg-[#EF4444]" />
          <span className="font-semibold tabular-nums">{faultCount}</span>
          <span className="text-[#536278]">active {faultCount === 1 ? 'fault' : 'faults'}</span>
        </button>

        <span className="hidden sm:inline text-[#E2E8F0]">|</span>

        <button
          type="button"
          onClick={onFilterSimDue}
          className="inline-flex items-center gap-2 text-[#101B2D] hover:text-[#D97706] transition-colors cursor-pointer"
        >
          <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
          <span className="font-semibold tabular-nums">{simDueCount}</span>
          <span className="text-[#536278]">SIMs due within {simWarningDays}d</span>
        </button>

        <span className="hidden sm:inline text-[#E2E8F0]">|</span>

        <button
          type="button"
          onClick={onFilterOffline}
          className="inline-flex items-center gap-2 text-[#101B2D] hover:text-[#64748B] transition-colors cursor-pointer"
        >
          <span className="w-2 h-2 rounded-full bg-[#64748B]" />
          <span className="font-semibold tabular-nums">{offlineCount}</span>
          <span className="text-[#536278]">offline &gt;10m</span>
        </button>
      </div>

      <button
        type="button"
        onClick={onReviewAlerts}
        className="inline-flex items-center gap-1 text-xs font-medium text-[#356AE6] hover:text-[#2857C8] transition-colors cursor-pointer self-start md:self-auto shrink-0"
      >
        <span>Review alerts</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </section>
  );
}
