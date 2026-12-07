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
  info: 'bg-slate-500/15 text-slate-300 border-slate-500/25',
  warning: 'bg-amber-500/15 text-amber-300 border-amber-500/25',
  critical: 'bg-red-500/15 text-red-300 border-red-500/25',
};

export function EventLog({ events, lastUpdatedIso, compact = false }: EventLogProps) {
  return (
    <div className="nmc-panel rounded-xl p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-[#60A5FA]" />
          <h4 className="text-[13px] font-semibold text-white">Event Log</h4>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#356AE6]/20 text-[#93C5FD] text-[10px] font-semibold">
            <Shield className="w-2.5 h-2.5" />
            Admin Only
          </span>
        </div>
        <span className="text-[11px] text-slate-500 tabular-nums">
          Updated {formatDateTimeIST(lastUpdatedIso)}
        </span>
      </div>

      {events.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-500">
          No telemetry events recorded for this battery yet.
        </div>
      ) : (
        <div className="divide-y divide-white/[0.05] border border-white/[0.06] rounded-lg overflow-hidden">
          {events.map((evt) => (
            <div
              key={evt.id}
              className={`px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2 hover:bg-white/[0.025] ${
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
                  <span className="font-semibold text-white text-xs">
                    {EVENT_TYPE_LABELS[evt.type]}
                  </span>
                  {!compact && (
                    <span className="font-mono text-[11px] text-[#60A5FA]">{evt.batteryId}</span>
                  )}
                </div>
                <p className="text-xs text-slate-400 leading-snug">{evt.description}</p>
              </div>
              <span className="text-[11px] text-slate-500 shrink-0 tabular-nums">
                {formatDateTimeIST(evt.timestampIso)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
