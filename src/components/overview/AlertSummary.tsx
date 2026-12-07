import { AlertOctagon, ArrowRight, Smartphone, WifiOff } from 'lucide-react';
import { formatDateTimeIST } from '../../utils/formatters';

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
  lastUpdatedIso,
  onReviewAlerts,
  onFilterFaults,
  onFilterSimDue,
  onFilterOffline,
}: AlertSummaryProps) {
  return (
    <section className="bg-white border border-[#E4E9F1] rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold text-[#172338]">Operational Alerts</h2>
          <span className="text-[11px] text-[#8795A8] tabular-nums">
            Last updated: {formatDateTimeIST(lastUpdatedIso)}
          </span>
        </div>

        <button
          type="button"
          onClick={onReviewAlerts}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#172338] text-white text-xs font-medium hover:bg-[#243656] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <span>Review alerts</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Critical Faults */}
        <button
          type="button"
          onClick={onFilterFaults}
          className="flex items-center gap-3 p-3 rounded-lg bg-red-50/70 border border-red-200/80 hover:bg-red-50 text-left transition-colors cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-red-100 text-red-600 flex items-center justify-center shrink-0">
            <AlertOctagon className="w-[18px] h-[18px]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-red-900 tabular-nums">
                {faultCount} active {faultCount === 1 ? 'fault' : 'faults'}
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide bg-red-100 text-red-700">
                Critical
              </span>
            </div>
            <p className="text-xs text-red-700/90 mt-0.5 truncate">
              BMS or sensor fault reported — inspect packs
            </p>
          </div>
        </button>

        {/* SIM Recharge Due */}
        <button
          type="button"
          onClick={onFilterSimDue}
          className="flex items-center gap-3 p-3 rounded-lg bg-amber-50/70 border border-amber-200/80 hover:bg-amber-50 text-left transition-colors cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Smartphone className="w-[18px] h-[18px]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-amber-950 tabular-nums">
                {simDueCount} SIMs due within {simWarningDays}d
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide bg-amber-100 text-amber-800">
                Warning
              </span>
            </div>
            <p className="text-xs text-amber-800/90 mt-0.5 truncate">
              Recharge needed to prevent telemetry drop
            </p>
          </div>
        </button>

        {/* Offline > 10m */}
        <button
          type="button"
          onClick={onFilterOffline}
          className="flex items-center gap-3 p-3 rounded-lg bg-slate-100/80 border border-slate-200 hover:bg-slate-100 text-left transition-colors cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-slate-200 text-slate-600 flex items-center justify-center shrink-0">
            <WifiOff className="w-[18px] h-[18px]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-800 tabular-nums">
                {offlineCount} batteries offline &gt;10m
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide bg-slate-200 text-slate-700">
                Offline
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5 truncate">
              No report for 10+ minutes; last-known retained
            </p>
          </div>
        </button>
      </div>
    </section>
  );
}
