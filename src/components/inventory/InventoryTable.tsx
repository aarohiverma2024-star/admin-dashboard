import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  UserPlus,
} from 'lucide-react';
import { BatteryPack, CustomerAccount } from '../../types/battery';
import {
  formatCurrent,
  formatDateTimeIST,
  formatRelativeTime,
  formatVoltage,
  getEffectiveStatus,
  getSimStatus,
} from '../../utils/formatters';
import { DEMO_REFERENCE_NOW_ISO } from '../../data/mockFleet';
import { SimStatusBadge, StatusBadge } from '../common/StatusBadge';
import { InventoryFilterState, SearchFilters } from './SearchFilters';

type SortField = 'id' | 'soc' | 'terminalVoltage' | 'simDays' | 'lastSeen';
type SortDir = 'asc' | 'desc';

interface InventoryTableProps {
  batteries: BatteryPack[];
  customers: CustomerAccount[];
  lowThresholdPct: number;
  simWarningDays: number;
  filters: InventoryFilterState;
  onFiltersChange: (next: InventoryFilterState) => void;
  onClearFilters: () => void;
  onSelectBattery: (batteryId: string) => void;
  onAssignCustomer: (battery: BatteryPack) => void;
  selectedBatteryId: string | null;
  pageSize?: number;
  title?: string;
  compactHeader?: boolean;
  lastUpdatedIso: string;
}

export function InventoryTable({
  batteries,
  customers,
  lowThresholdPct,
  simWarningDays,
  filters,
  onFiltersChange,
  onClearFilters,
  onSelectBattery,
  onAssignCustomer,
  selectedBatteryId,
  pageSize = 12,
  title = 'Battery Inventory',
  compactHeader = false,
  lastUpdatedIso,
}: InventoryTableProps) {
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [page, setPage] = useState(1);

  const locations = useMemo(
    () => Array.from(new Set(batteries.map((b) => b.location.city))).sort(),
    [batteries]
  );

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return batteries.filter((b) => {
      const effectiveStatus = getEffectiveStatus(b, lowThresholdPct);
      const simStatus = getSimStatus(b.sim.daysRemaining, simWarningDays);

      if (q) {
        const match =
          b.id.toLowerCase().includes(q) ||
          b.nickname.toLowerCase().includes(q) ||
          (b.customerName?.toLowerCase().includes(q) ?? false) ||
          (b.customerEmail?.toLowerCase().includes(q) ?? false) ||
          b.location.city.toLowerCase().includes(q);
        if (!match) return false;
      }

      if (filters.status !== 'all' && effectiveStatus !== filters.status) return false;
      if (filters.customer === 'unassigned' && b.customerEmail !== null) return false;
      if (
        filters.customer !== 'all' &&
        filters.customer !== 'unassigned' &&
        b.customerEmail !== filters.customer
      ) {
        return false;
      }
      if (filters.simStatus !== 'all' && simStatus !== filters.simStatus) return false;
      if (filters.location !== 'all' && b.location.city !== filters.location) return false;
      return true;
    });
  }, [batteries, filters, lowThresholdPct, simWarningDays]);

  const sorted = useMemo(() => {
    if (!sortField) return filtered;
    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'id') cmp = a.id.localeCompare(b.id);
      else if (sortField === 'soc') cmp = a.soc - b.soc;
      else if (sortField === 'terminalVoltage') cmp = a.terminalVoltage - b.terminalVoltage;
      else if (sortField === 'simDays') cmp = a.sim.daysRemaining - b.sim.daysRemaining;
      else if (sortField === 'lastSeen') {
        cmp = new Date(a.lastSeenIso).getTime() - new Date(b.lastSeenIso).getTime();
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'soc' || field === 'simDays' ? 'asc' : 'desc');
    }
    setPage(1);
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3 text-slate-600" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-[#60A5FA]" />
    ) : (
      <ArrowDown className="w-3 h-3 text-[#60A5FA]" />
    );
  };

  return (
    <section className="nmc-panel rounded-xl overflow-hidden">
      <div className="px-5 py-3 border-b border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-baseline gap-2.5">
          <h2 className="text-[13.5px] font-semibold text-white">{title}</h2>
          {!compactHeader && (
            <span className="text-[11.5px] text-slate-500">
              Daly BMS telemetry · 10m offline threshold
            </span>
          )}
        </div>
        <span className="text-[11px] text-slate-500 tabular-nums">
          Last updated {formatDateTimeIST(lastUpdatedIso)}
        </span>
      </div>

      <SearchFilters
        filters={filters}
        onChange={(next) => {
          setPage(1);
          onFiltersChange(next);
        }}
        onClear={() => {
          setPage(1);
          onClearFilters();
        }}
        customers={customers}
        locations={locations}
        resultCount={sorted.length}
        totalCount={batteries.length}
      />

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[900px]">
          <thead>
            <tr className="border-b border-white/[0.06] bg-white/[0.02] text-[11px] font-medium text-slate-500">
              <th className="py-2.5 pl-5 pr-3 font-medium">
                <button
                  type="button"
                  onClick={() => handleSort('id')}
                  className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                >
                  Battery
                  {renderSortIcon('id')}
                </button>
              </th>
              <th className="py-2.5 px-3 font-medium">Status</th>
              <th className="py-2.5 px-3 font-medium">Customer</th>
              <th className="py-2.5 px-3 font-medium">
                <button
                  type="button"
                  onClick={() => handleSort('soc')}
                  className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                >
                  SOC
                  {renderSortIcon('soc')}
                </button>
              </th>
              <th className="py-2.5 px-3 font-medium">
                <button
                  type="button"
                  onClick={() => handleSort('terminalVoltage')}
                  className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                >
                  Terminal V / Current
                  {renderSortIcon('terminalVoltage')}
                </button>
              </th>
              <th className="py-2.5 px-3 font-medium">
                <button
                  type="button"
                  onClick={() => handleSort('simDays')}
                  className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                >
                  SIM
                  {renderSortIcon('simDays')}
                </button>
              </th>
              <th className="py-2.5 px-3 font-medium">
                <button
                  type="button"
                  onClick={() => handleSort('lastSeen')}
                  className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                >
                  Last Seen (IST)
                  {renderSortIcon('lastSeen')}
                </button>
              </th>
              <th className="py-2.5 pl-3 pr-5 text-right font-medium">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-white/[0.045] text-[12.5px]">
            {pageItems.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-xs text-slate-500">
                  No batteries match the current filters.
                </td>
              </tr>
            ) : (
              pageItems.map((battery) => {
                const status = getEffectiveStatus(battery, lowThresholdPct);
                const simStatus = getSimStatus(battery.sim.daysRemaining, simWarningDays);
                const isOffline = status === 'offline';
                const isFault = status === 'fault';
                const isSelected = selectedBatteryId === battery.id;

                const socBarColor = isOffline
                  ? 'bg-[#64748B]'
                  : status === 'fault'
                  ? 'bg-[#EF4444]'
                  : status === 'low'
                  ? 'bg-[#F59E0B]'
                  : status === 'charging'
                  ? 'bg-[#10B981]'
                  : 'bg-[#356AE6]';

                return (
                  <tr
                    key={battery.id}
                    onClick={() => onSelectBattery(battery.id)}
                    className={`group transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#356AE6]/15'
                        : isFault
                        ? 'bg-red-500/[0.06] hover:bg-red-500/[0.1]'
                        : isOffline
                        ? 'bg-white/[0.01] hover:bg-white/[0.03]'
                        : 'hover:bg-white/[0.035]'
                    }`}
                  >
                    <td
                      className={`py-2.5 pl-5 pr-3 ${
                        isFault
                          ? 'border-l-2 border-l-[#EF4444]'
                          : 'border-l-2 border-l-transparent'
                      }`}
                    >
                      <div
                        className={`font-mono font-semibold text-[12.5px] ${
                          isOffline ? 'text-slate-500' : 'text-white'
                        }`}
                      >
                        {battery.id}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {battery.nickname} · {battery.location.city}
                      </div>
                    </td>

                    <td className="py-2.5 px-3">
                      <StatusBadge status={status} />
                    </td>

                    <td className="py-2.5 px-3">
                      {battery.customerEmail ? (
                        <div className={isOffline ? 'opacity-60' : ''}>
                          <div className="font-medium text-slate-200 text-[12.5px]">
                            {battery.customerName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {battery.customerEmail}
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-[12px] text-slate-500">Unassigned</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAssignCustomer(battery);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#356AE6]/20 text-[#93C5FD] hover:bg-[#356AE6] hover:text-white text-[11px] font-medium transition-colors cursor-pointer"
                          >
                            <UserPlus className="w-3 h-3" />
                            Assign
                          </button>
                        </div>
                      )}
                    </td>

                    <td className="py-2.5 px-3">
                      <div className={`w-24 ${isOffline ? 'opacity-50' : ''}`}>
                        <div className="flex items-center justify-between text-[12px] tabular-nums mb-1">
                          <span className={isOffline ? 'text-slate-500' : 'text-white font-medium'}>
                            {battery.soc}%
                          </span>
                          {isOffline && (
                            <span className="text-[9.5px] text-slate-500">last</span>
                          )}
                        </div>
                        <div className="h-1 w-full rounded-full bg-white/[0.08] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${socBarColor}`}
                            style={{ width: `${battery.soc}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="py-2.5 px-3 tabular-nums">
                      <div className={isOffline ? 'text-slate-500' : 'text-slate-200'}>
                        <span className="font-medium">{formatVoltage(battery.terminalVoltage)}</span>
                        <span
                          className={`ml-2 text-[11.5px] ${
                            isOffline
                              ? 'text-slate-500'
                              : battery.current > 0
                              ? 'text-[#34D399]'
                              : battery.current < 0
                              ? 'text-[#60A5FA]'
                              : 'text-slate-500'
                          }`}
                        >
                          {formatCurrent(battery.current)}
                        </span>
                      </div>
                    </td>

                    <td className="py-2.5 px-3">
                      <div className={isOffline ? 'opacity-60' : ''}>
                        <SimStatusBadge
                          status={simStatus}
                          daysRemaining={battery.sim.daysRemaining}
                        />
                      </div>
                    </td>

                    <td className="py-2.5 px-3 tabular-nums">
                      <div className={isOffline ? 'text-slate-500 text-[12px]' : 'text-slate-200 text-[12px]'}>
                        {formatRelativeTime(battery.lastSeenIso, DEMO_REFERENCE_NOW_ISO)}
                      </div>
                      <div className="text-[10.5px] text-slate-500">
                        {formatDateTimeIST(battery.lastSeenIso)}
                      </div>
                    </td>

                    <td className="py-2.5 pl-3 pr-5 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectBattery(battery.id);
                        }}
                        className="px-2.5 py-1 rounded-md text-[12px] font-medium text-slate-400 group-hover:text-[#93C5FD] group-hover:bg-[#356AE6]/15 transition-colors cursor-pointer"
                      >
                        Inspect →
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="px-5 py-2.5 border-t border-white/[0.06] bg-white/[0.015] flex items-center justify-between text-[11.5px] text-slate-500">
        <span className="tabular-nums">
          Page <strong className="text-white font-medium">{safePage}</strong> of{' '}
          <strong className="text-white font-medium">{totalPages}</strong> · {sorted.length} packs
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Prev
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
