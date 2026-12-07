import { useMemo, useState } from 'react';
import { Calendar, RotateCcw, Search, Shield } from 'lucide-react';
import { BatteryEvent, EventSeverity, EventType } from '../types/battery';
import { formatDateIST, formatDateTimeIST } from '../utils/formatters';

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
  const [dateFilter, setDateFilter] = useState('');

  const hasFilters =
    search.trim() !== '' || severity !== 'all' || typeFilter !== 'all' || dateFilter !== '';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const expectedIstDate = dateFilter
      ? `${dateFilter.slice(8, 10)}-${dateFilter.slice(5, 7)}-${dateFilter.slice(0, 4)}`
      : '';

    return events.filter((e) => {
      if (severity !== 'all' && e.severity !== severity) return false;
      if (typeFilter !== 'all' && e.type !== typeFilter) return false;
      if (expectedIstDate && formatDateIST(e.timestampIso) !== expectedIstDate) return false;
      if (
        q &&
        !e.batteryId.toLowerCase().includes(q) &&
        !e.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [events, search, severity, typeFilter, dateFilter]);

  return (
    <section className="nmc-panel rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-white">
            Fleet Event Log ({filtered.length})
          </h2>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#356AE6]/20 text-[#93C5FD] text-[10px] font-semibold">
            <Shield className="w-2.5 h-2.5" />
            Admin Only
          </span>
        </div>
        <span className="text-[11px] text-slate-500 tabular-nums">
          Updated {formatDateTimeIST(lastUpdatedIso)}
        </span>
      </div>

      <div className="px-5 py-2.5 border-b border-white/[0.06] flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by Battery ID or description..."
            className="w-full h-8 pl-8 pr-3 rounded-md bg-white/[0.05] border border-white/[0.08] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#356AE6]"
          />
        </div>

        <div className="relative">
          <Calendar className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="date"
            aria-label="Filter events by date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="h-8 pl-8 pr-2.5 rounded-md bg-[#0D1320] border border-white/[0.08] text-xs text-slate-200 focus:outline-none focus:border-[#356AE6]"
          />
        </div>

        <select
          value={severity}
          onChange={(e) => setSeverity(e.target.value as 'all' | EventSeverity)}
          className="h-8 px-2.5 rounded-md bg-[#0D1320] border border-white/[0.08] text-xs text-slate-200"
        >
          <option value="all">All severities</option>
          <option value="critical">Critical</option>
          <option value="warning">Warning</option>
          <option value="info">Info</option>
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | EventType)}
          className="h-8 px-2.5 rounded-md bg-[#0D1320] border border-white/[0.08] text-xs text-slate-200"
        >
          <option value="all">All event types</option>
          {(Object.keys(EVENT_LABELS) as EventType[]).map((t) => (
            <option key={t} value={t}>
              {EVENT_LABELS[t]}
            </option>
          ))}
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSeverity('all');
              setTypeFilter('all');
              setDateFilter('');
            }}
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md text-xs font-medium text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[760px]">
          <thead>
            <tr className="bg-white/[0.02] border-b border-white/[0.06] text-[11px] font-medium text-slate-500">
              <th className="py-2.5 pl-5 pr-3">Timestamp (IST)</th>
              <th className="py-2.5 px-3">Battery ID</th>
              <th className="py-2.5 px-3">Event Type</th>
              <th className="py-2.5 px-3">Severity</th>
              <th className="py-2.5 pl-3 pr-5">Description</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.045] text-xs">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                  No events match the selected filters.
                </td>
              </tr>
            ) : (
              filtered.map((evt) => (
                <tr key={evt.id} className="hover:bg-white/[0.03]">
                  <td className="py-2.5 pl-5 pr-3 text-slate-400 whitespace-nowrap tabular-nums">
                    {formatDateTimeIST(evt.timestampIso)}
                  </td>
                  <td className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => onSelectBattery(evt.batteryId)}
                      className="font-mono font-semibold text-[#60A5FA] hover:underline cursor-pointer"
                    >
                      {evt.batteryId}
                    </button>
                  </td>
                  <td className="py-2.5 px-3 font-medium text-white whitespace-nowrap">
                    {EVENT_LABELS[evt.type]}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase border ${
                        evt.severity === 'critical'
                          ? 'bg-red-500/15 text-red-300 border-red-500/25'
                          : evt.severity === 'warning'
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/25'
                          : 'bg-slate-500/15 text-slate-300 border-slate-500/25'
                      }`}
                    >
                      {evt.severity}
                    </span>
                  </td>
                  <td className="py-2.5 pl-3 pr-5 text-slate-400">{evt.description}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
