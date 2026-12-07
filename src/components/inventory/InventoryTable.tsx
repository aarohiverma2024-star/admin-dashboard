import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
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
  pageSize = 10,
  title = 'Battery Inventory',
  compactHeader = false,
  lastUpdatedIso,
}: InventoryTableProps) {
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [page, setPage] = useState(1);

  const locations = useMemo(() => {
    return Array.from(new Set(batteries.map((b) => b.location.city))).sort();
  }, [batteries]);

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

      if (filters.status !== 'all' && effectiveStatus !== filters.status) {
        return false;
      }

      if (filters.customer === 'unassigned' && b.customerEmail !== null) {
        return false;
      } else if (
        filters.customer !== 'all' &&
        filters.customer !== 'unassigned' &&
        b.customerEmail !== filters.customer
      ) {
        return false;
      }

      if (filters.simStatus !== 'all' && simStatus !== filters.simStatus) {
        return false;
      }

      if (filters.location !== 'all' && b.location.city !== filters.location) {
        return false;
      }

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
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-[#356AE6]" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-[#356AE6]" />
    );
  };

  const handleFiltersUpdate = (next: InventoryFilterState) => {
    setPage(1);
    onFiltersChange(next);
  };

  return (
    <section className="bg-white border border-[#E4E9F1] rounded-xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-[#E4E9F1] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#172338]">{title}</h2>
          {!compactHeader && (
            <p className="text-xs text-[#5B6B82]">
              Illustrative fleet telemetry · Terminal Voltage from Daly BMS · Offline threshold 10 min
            </p>
          )}
        </div>
        <span className="text-[11px] text-[#8795A8] tabular-nums">
          Last updated: {formatDateTimeIST(lastUpdatedIso)}
        </span>
      </div>

      {/* Filters */}
      <SearchFilters
        filters={filters}
        onChange={handleFiltersUpdate}
        onClear={() => {
          setPage(1);
          onClearFilters();
        }}
        customers={customers}
        locations={locations}
        resultCount={sorted.length}
        totalCount={batteries.length}
      />

      {/* Responsive Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[880px]">
          <thead>
            <tr className="border-b border-[#E4E9F1] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#5B6B82]">
              <th className="py-3 pl-4 pr-3">
                <button
                  type="button"
                  onClick={() => handleSort('id')}
                  className="inline-flex items-center gap-1 hover:text-[#172338] cursor-pointer"
                >
                  Battery ID &amp; Status
                  {renderSortIcon('id')}
                </button>
              </th>
              <th className="py-3 px-3">Customer</th>
              <th className="py-3 px-3">
                <button
                  type="button"
                  onClick={() => handleSort('soc')}
                  className="inline-flex items-center gap-1 hover:text-[#172338] cursor-pointer"
                >
                  SOC (%)
                  {renderSortIcon('soc')}
                </button>
              </th>
              <th className="py-3 px-3">
                <button
                  type="button"
                  onClick={() => handleSort('terminalVoltage')}
                  className="inline-flex items-center gap-1 hover:text-[#172338] cursor-pointer"
                >
                  Terminal Voltage
                  {renderSortIcon('terminalVoltage')}
                </button>
              </th>
              <th className="py-3 px-3">
                <button
                  type="button"
                  onClick={() => handleSort('simDays')}
                  className="inline-flex items-center gap-1 hover:text-[#172338] cursor-pointer"
                >
                  SIM Recharge
                  {renderSortIcon('simDays')}
                </button>
              </th>
              <th className="py-3 px-3">
                <button
                  type="button"
                  onClick={() => handleSort('lastSeen')}
                  className="inline-flex items-center gap-1 hover:text-[#172338] cursor-pointer"
                >
                  Last Seen (IST)
                  {renderSortIcon('lastSeen')}
                </button>
              </th>
              <th className="py-3 pl-3 pr-4 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#F1F4F9] text-[13px]">
            {pageItems.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-sm text-[#5B6B82]">
                  No batteries match the selected filters.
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
                  ? 'bg-slate-400'
                  : status === 'fault'
                  ? 'bg-red-500'
                  : status === 'low'
                  ? 'bg-amber-500'
                  : status === 'charging'
                  ? 'bg-emerald-500'
                  : 'bg-[#356AE6]';

                return (
                  <tr
                    key={battery.id}
                    onClick={() => onSelectBattery(battery.id)}
                    className={`transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#EFF4FF]/70'
                        : isFault
                        ? 'bg-red-50/35 hover:bg-red-50/60'
                        : isOffline
                        ? 'bg-slate-50/50 hover:bg-slate-100/70'
                        : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {/* Battery ID + Status */}
                    <td
                      className={`py-3 pl-4 pr-3 ${
                        isFault ? 'border-l-3 border-l-red-500' : 'border-l-3 border-l-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-mono font-semibold text-[13px] ${
                                isOffline ? 'text-slate-500' : 'text-[#172338]'
                              }`}
                            >
                              {battery.id}
                            </span>
                            <StatusBadge status={status} />
                          </div>
                          <div className="text-[11px] text-[#8795A8] mt-0.5">
                            {battery.nickname} · {battery.location.city}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Customer */}
                    <td className="py-3 px-3">
                      {battery.customerEmail ? (
                        <div className={isOffline ? 'opacity-70' : ''}>
                          <div className="font-medium text-[#172338] text-[13px]">
                            {battery.customerName}
                          </div>
                          <div className="text-[11.5px] text-[#5B6B82]">
                            {battery.customerEmail}
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-[#8795A8] italic">
                            Unassigned
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAssignCustomer(battery);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#EFF4FF] text-[#2958C7] hover:bg-[#DCE8FF] text-[11px] font-medium transition-colors cursor-pointer"
                          >
                            <UserPlus className="w-3 h-3" />
                            Assign customer
                          </button>
                        </div>
                      )}
                    </td>

                    {/* SOC % */}
                    <td className="py-3 px-3">
                      <div className={`w-28 ${isOffline ? 'opacity-60' : ''}`}>
                        <div className="flex items-center justify-between text-xs tabular-nums mb-1">
                          <span
                            className={`font-semibold ${
                              isOffline ? 'text-slate-500' : 'text-[#172338]'
                            }`}
                          >
                            {battery.soc}%
                          </span>
                          {isOffline && (
                            <span className="text-[10px] text-slate-400">last known</span>
                          )}
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${socBarColor}`}
                            style={{ width: `${battery.soc}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Terminal Voltage & Current */}
                    <td className="py-3 px-3 tabular-nums">
                      <div className={isOffline ? 'text-slate-400' : 'text-[#172338]'}>
                        <div className="font-semibold text-[13px]">
                          {formatVoltage(battery.terminalVoltage)}
                        </div>
                        <div
                          className={`text-[11px] ${
                            isOffline
                              ? 'text-slate-400'
                              : battery.current > 0
                              ? 'text-emerald-600'
                              : battery.current < 0
                              ? 'text-[#356AE6]'
                              : 'text-[#8795A8]'
                          }`}
                        >
                          {formatCurrent(battery.current)}
                        </div>
                      </div>
                    </td>

                    {/* SIM Recharge Status */}
                    <td className="py-3 px-3">
                      <div className={isOffline ? 'opacity-75' : ''}>
                        <SimStatusBadge
                          status={simStatus}
                          daysRemaining={battery.sim.daysRemaining}
                        />
                        <div className="text-[11px] text-[#8795A8] mt-0.5">
                          {battery.sim.carrier}
                        </div>
                      </div>
                    </td>

                    {/* Last Seen Time */}
                    <td className="py-3 px-3 tabular-nums">
                      <div
                        className={`text-xs font-medium ${
                          isOffline ? 'text-slate-500' : 'text-[#172338]'
                        }`}
                      >
                        {formatRelativeTime(battery.lastSeenIso, DEMO_REFERENCE_NOW_ISO)}
                      </div>
                      <div className="text-[11px] text-[#8795A8]">
                        {formatDateTimeIST(battery.lastSeenIso)}
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-3 pl-3 pr-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectBattery(battery.id);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E4E9F1] bg-white hover:bg-[#F5F7FA] hover:border-slate-300 text-xs font-medium text-[#172338] transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#5B6B82]" />
                        Details
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="px-4 py-3 border-t border-[#E4E9F1] bg-[#FAFBFD] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#5B6B82]">
        <span className="tabular-nums">
          Page <strong className="text-[#172338]">{safePage}</strong> of{' '}
          <strong className="text-[#172338]">{totalPages}</strong> ({sorted.length} records)
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E4E9F1] bg-white text-xs font-medium text-[#172338] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Previous
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E4E9F1] bg-white text-xs font-medium text-[#172338] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 cursor-pointer"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
