import { BatteryStatus } from '../../types/battery';
import { formatDateTimeIST, STATUS_META } from '../../utils/formatters';

interface FleetStatusBreakdownProps {
  counts: Record<BatteryStatus, number>;
  total: number;
  lastUpdatedIso: string;
  onSelectStatus: (status: BatteryStatus) => void;
}

const ORDER: BatteryStatus[] = [
  'charging',
  'discharging',
  'idle',
  'low',
  'fault',
  'offline',
];

const BAR_COLORS: Record<BatteryStatus, string> = {
  charging: 'bg-emerald-500',
  discharging: 'bg-[#356AE6]',
  idle: 'bg-slate-400',
  low: 'bg-amber-500',
  fault: 'bg-red-600',
  offline: 'bg-slate-500/70',
};

export function FleetStatusBreakdown({
  counts,
  total,
  lastUpdatedIso,
  onSelectStatus,
}: FleetStatusBreakdownProps) {
  return (
    <div className="bg-white border border-[#E4E9F1] rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-[#172338]">Fleet Status Distribution</h3>
          <p className="text-xs text-[#5B6B82]">
            Click any state to filter the inventory table
          </p>
        </div>
        <span className="text-[11px] text-[#8795A8] tabular-nums">
          Last updated: {formatDateTimeIST(lastUpdatedIso)}
        </span>
      </div>

      {/* Stacked proportion bar */}
      <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-100 gap-0.5">
        {ORDER.map((status) => {
          const pct = total > 0 ? (counts[status] / total) * 100 : 0;
          if (pct <= 0) return null;
          return (
            <button
              key={status}
              type="button"
              style={{ width: `${pct}%` }}
              onClick={() => onSelectStatus(status)}
              title={`${STATUS_META[status].label}: ${counts[status]} (${pct.toFixed(1)}%)`}
              className={`h-full transition-opacity hover:opacity-85 cursor-pointer ${BAR_COLORS[status]}`}
            />
          );
        })}
      </div>

      {/* Legend chips */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mt-3.5">
        {ORDER.map((status) => {
          const meta = STATUS_META[status];
          const count = counts[status];
          const pct = total > 0 ? ((count / total) * 100).toFixed(1) : '0.0';
          return (
            <button
              key={status}
              type="button"
              onClick={() => onSelectStatus(status)}
              className="flex flex-col p-2.5 rounded-lg border border-[#E4E9F1] hover:border-[#356AE6]/40 hover:bg-[#F8FAFC] text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${meta.dotColor}`} />
                <span className="text-xs font-medium text-[#5B6B82]">{meta.label}</span>
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-base font-semibold text-[#172338] tabular-nums">
                  {count}
                </span>
                <span className="text-[11px] text-[#8795A8] tabular-nums">{pct}%</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
