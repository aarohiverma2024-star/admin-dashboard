import { FileText, Shield } from 'lucide-react';
import { BatteryEvent, EventSeverity, EventType } from '../../types/battery';
import { formatDateTimeIST } from '../../utils/formatters';

interface EventLogProps {
  events: BatteryEvent[];
  lastUpdatedIso: string;
  compact?: boolean;
}

const EVENT_TYPE_LABELS: Record<EventType, string> = {
  charge_started: 'Charge Started',
  charge_stopped: 'Charge Stopped',
  bms_fault: 'BMS Fault',
  offline: 'Offline Event',
  online_restored: 'Online Restored',
  low_soc: 'Low Battery SOC',
  sim_warning: 'SIM Recharge Warning',
  assignment_changed: 'Assignment Updated',
};

const SEVERITY_BADGE: Record<EventSeverity, string> = {
  info: 'bg-slate-100 text-slate-700 border-slate-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  critical: 'bg-red-50 text-red-700 border-red-200',
};

export function EventLog({ events, lastUpdatedIso, compact = false }: EventLogProps) {
  return (
    <div className="bg-white border border-[#E4E9F1] rounded-xl p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-[#356AE6]" />
          <h4 className="text-sm font-semibold text-[#172338]">Event Log</h4>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EFF4FF] text-[#2958C7] text-[10px] font-semibold">
            <Shield className="w-2.5 h-2.5" />
            Admin Only
          </span>
        </div>
        <span className="text-[11px] text-[#8795A8] tabular-nums">
          Last updated: {formatDateTimeIST(lastUpdatedIso)}
        </span>
      </div>

      {events.length === 0 ? (
        <div className="py-8 text-center text-xs text-[#8795A8]">
          No telemetry events recorded for this battery yet.
        </div>
      ) : (
        <div className="divide-y divide-[#F1F4F9] border border-[#EEF2F7] rounded-lg overflow-hidden">
          {events.map((evt) => (
            <div
              key={evt.id}
              className={`px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2 bg-white hover:bg-[#FAFBFD] ${
                compact ? 'text-xs' : 'text-[13px]'
              }`}
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide border ${
                      SEVERITY_BADGE[evt.severity]
                    }`}
                  >
                    {evt.severity}
                  </span>
                  <span className="font-semibold text-[#172338] text-xs">
                    {EVENT_TYPE_LABELS[evt.type]}
                  </span>
                  {!compact && (
                    <span className="font-mono text-[11px] text-[#356AE6]">{evt.batteryId}</span>
                  )}
                </div>
                <p className="text-xs text-[#5B6B82] leading-snug">{evt.description}</p>
              </div>
              <span className="text-[11px] text-[#8795A8] shrink-0 tabular-nums">
                {formatDateTimeIST(evt.timestampIso)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
