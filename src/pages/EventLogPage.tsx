import { useMemo, useState } from 'react';
import { Search, Shield } from 'lucide-react';
import { BatteryEvent, EventSeverity, EventType } from '../types/battery';
import { formatDateTimeIST } from '../utils/formatters';

interface EventLogPageProps {
  events: BatteryEvent[];
  lastUpdatedIso: string;
  onSelectBattery: (batteryId: string) => void;
}

const EVENT_LABELS: Record<EventType, string> = {
  charge_started: 'Charge Started',
  charge_stopped: 'Charge Stopped',
  bms_fault: 'BMS Fault',
  offline: 'Offline Event',
  online_restored: 'Online Restored',
  low_soc: 'Low SOC',
  sim_warning: 'SIM Warning',
  assignment_changed: 'Assignment Changed',
};

export function EventLogPage({
  events,
  lastUpdatedIso,
  onSelectBattery,
}: EventLogPageProps) {
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState<'all' | EventSeverity>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | EventType>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      if (severity !== 'all' && e.severity !== severity) return false;
      if (typeFilter !== 'all' && e.type !== typeFilter) return false;
      if (
        q &&
        !e.batteryId.toLowerCase().includes(q) &&
        !e.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [events, search, severity, typeFilter]);

  return (
    <section className="bg-white border border-[#E4E9F1] rounded-xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
      <div className="px-5 py-4 border-b border-[#E4E9F1] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-[#172338]">
            Fleet Event Log ({filtered.length})
          </h2>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EFF4FF] text-[#2958C7] text-[10px] font-semibold">
            <Shield className="w-2.5 h-2.5" />
            Admin Only
          </span>
        </div>
        <span className="text-[11px] text-[#8795A8] tabular-nums">
          Last updated: {formatDateTimeIST(lastUpdatedIso)}
        </span>
      </div>

      {/* Filters */}
      <div className="px-5 py-3 border-b border-[#E4E9F1] bg-[#FAFBFD] flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#8795A8] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by Battery ID or description..."
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-white border border-[#E4E9F1] text-sm text-[#172338] focus:outline-none focus:border-[#356AE6]"
          />
        </div>

        <select
          value={severity}
          onChange={(e) => setSeverity(e.target.value as 'all' | EventSeverity)}
          className="h-9 px-3 rounded-lg bg-white border border-[#E4E9F1] text-xs text-[#172338]"
        >
          <option value="all">All severities</option>
          <option value="critical">Critical</option>
          <option value="warning">Warning</option>
          <option value="info">Info</option>
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | EventType)}
          className="h-9 px-3 rounded-lg bg-white border border-[#E4E9F1] text-xs text-[#172338]"
        >
          <option value="all">All event types</option>
          {(Object.keys(EVENT_LABELS) as EventType[]).map((t) => (
            <option key={t} value={t}>
              {EVENT_LABELS[t]}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[760px]">
          <thead>
            <tr className="bg-[#F8FAFC] border-b border-[#E4E9F1] text-[11px] font-semibold uppercase tracking-wider text-[#5B6B82]">
              <th className="py-3 pl-5 pr-3">Timestamp (IST)</th>
              <th className="py-3 px-3">Battery ID</th>
              <th className="py-3 px-3">Event Type</th>
              <th className="py-3 px-3">Severity</th>
              <th className="py-3 pl-3 pr-5">Description</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F4F9] text-xs">
            {filtered.map((evt) => (
              <tr key={evt.id} className="hover:bg-[#FAFBFD]">
                <td className="py-3 pl-5 pr-3 text-[#5B6B82] whitespace-nowrap tabular-nums">
                  {formatDateTimeIST(evt.timestampIso)}
                </td>
                <td className="py-3 px-3">
                  <button
                    type="button"
                    onClick={() => onSelectBattery(evt.batteryId)}
                    className="font-mono font-semibold text-[#356AE6] hover:underline cursor-pointer"
                  >
                    {evt.batteryId}
                  </button>
                </td>
                <td className="py-3 px-3 font-medium text-[#172338] whitespace-nowrap">
                  {EVENT_LABELS[evt.type]}
                </td>
                <td className="py-3 px-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase border ${
                      evt.severity === 'critical'
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : evt.severity === 'warning'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {evt.severity}
                  </span>
                </td>
                <td className="py-3 pl-3 pr-5 text-[#5B6B82]">{evt.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
