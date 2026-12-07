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
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3 text-[#CBD5E1]" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-[#356AE6]" />
    ) : (
      <ArrowDown className="w-3 h-3 text-[#356AE6]" />
    );
  };

  return (
    <section className="bg-white border border-[#E6EAF0] rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3 border-b border-[#EFF2F7] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-baseline gap-2.5">
          <h2 className="text-[13.5px] font-semibold text-[#101B2D]">{title}</h2>
          {!compactHeader && (
            <span className="text-[11.5px] text-[#8492A6]">
              Daly BMS telemetry · 10m offline threshold
            </span>
          )}
        </div>
        <span className="text-[11px] text-[#8492A6] tabular-nums">
          Last updated {formatDateTimeIST(lastUpdatedIso)}
        </span>
      </div>

      {/* Linear Toolbar Filters */}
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

      {/* Compact Linear Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[900px]">
          <thead>
            <tr className="border-b border-[#EFF2F7] bg-[#FAFBFD] text-[11px] font-medium text-[#8492A6]">
              <th className="py-2.5 pl-5 pr-3 font-medium">
                <button
                  type="button"
                  onClick={() => handleSort('id')}
                  className="inline-flex items-center gap-1 hover:text-[#101B2D] cursor-pointer"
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
                  className="inline-flex items-center gap-1 hover:text-[#101B2D] cursor-pointer"
                >
                  SOC
                  {renderSortIcon('soc')}
                </button>
              </th>
              <th className="py-2.5 px-3 font-medium">
                <button
                  type="button"
                  onClick={() => handleSort('terminalVoltage')}
                  className="inline-flex items-center gap-1 hover:text-[#101B2D] cursor-pointer"
                >
                  Terminal V / Current
                  {renderSortIcon('terminalVoltage')}
                </button>
              </th>
              <th className="py-2.5 px-3 font-medium">
                <button
                  type="button"
                  onClick={() => handleSort('simDays')}
                  className="inline-flex items-center gap-1 hover:text-[#101B2D] cursor-pointer"
                >
                  SIM
                  {renderSortIcon('simDays')}
                </button>
              </th>
              <th className="py-2.5 px-3 font-medium">
                <button
                  type="button"
                  onClick={() => handleSort('lastSeen')}
                  className="inline-flex items-center gap-1 hover:text-[#101B2D] cursor-pointer"
                >
                  Last Seen (IST)
                  {renderSortIcon('lastSeen')}
                </button>
              </th>
              <th className="py-2.5 pl-3 pr-5 text-right font-medium">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#F1F4F8] text-[12.5px]">
            {pageItems.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-xs text-[#8492A6]">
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
                  ? 'bg-[#94A3B8]'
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
                        ? 'bg-[#EFF4FF]/60'
                        : isFault
                        ? 'bg-red-50/25 hover:bg-red-50/50'
                        : isOffline
                        ? 'bg-slate-50/40 hover:bg-slate-100/60'
                        : 'hover:bg-[#F7F9FC]'
                    }`}
                  >
                    {/* Battery ID + Nickname */}
                    <td
                      className={`py-2.5 pl-5 pr-3 ${
                        isFault
                          ? 'border-l-2 border-l-[#EF4444]'
                          : 'border-l-2 border-l-transparent'
                      }`}
                    >
                      <div
                        className={`font-mono font-semibold text-[12.5px] ${
                          isOffline ? 'text-[#64748B]' : 'text-[#101B2D]'
                        }`}
                      >
                        {battery.id}
                      </div>
                      <div className="text-[11px] text-[#8492A6]">
                        {battery.nickname} · {battery.location.city}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-2.5 px-3">
                      <StatusBadge status={status} />
                    </td>

                    {/* Customer */}
                    <td className="py-2.5 px-3">
                      {battery.customerEmail ? (
                        <div className={isOffline ? 'opacity-65' : ''}>
                          <div className="font-medium text-[#101B2D] text-[12.5px]">
                            {battery.customerName}
                          </div>
                          <div className="text-[11px] text-[#8492A6]">
                            {battery.customerEmail}
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-[12px] text-[#8492A6]">Unassigned</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAssignCustomer(battery);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EFF4FF] text-[#356AE6] hover:bg-[#DCE8FF] text-[11px] font-medium transition-colors cursor-pointer"
                          >
                            <UserPlus className="w-3 h-3" />
                            Assign
                          </button>
                        </div>
                      )}
                    </td>

                    {/* SOC */}
                    <td className="py-2.5 px-3">
                      <div className={`w-24 ${isOffline ? 'opacity-55' : ''}`}>
                        <div className="flex items-center justify-between text-[12px] tabular-nums mb-1">
                          <span
                            className={`font-medium ${
                              isOffline ? 'text-[#64748B]' : 'text-[#101B2D]'
                            }`}
                          >
                            {battery.soc}%
                          </span>
                          {isOffline && (
                            <span className="text-[9.5px] text-[#8492A6]">last</span>
                          )}
                        </div>
                        <div className="h-1 w-full rounded-full bg-slate-200/80 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${socBarColor}`}
                            style={{ width: `${battery.soc}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Terminal Voltage & Current */}
                    <td className="py-2.5 px-3 tabular-nums">
                      <div className={isOffline ? 'text-[#94A3B8]' : 'text-[#101B2D]'}>
                        <span className="font-medium">{formatVoltage(battery.terminalVoltage)}</span>
                        <span
                          className={`ml-2 text-[11.5px] ${
                            isOffline
                              ? 'text-[#94A3B8]'
                              : battery.current > 0
                              ? 'text-[#10B981]'
                              : battery.current < 0
                              ? 'text-[#3B82F6]'
                              : 'text-[#8492A6]'
                          }`}
                        >
                          {formatCurrent(battery.current)}
                        </span>
                      </div>
                    </td>

                    {/* SIM */}
                    <td className="py-2.5 px-3">
                      <div className={isOffline ? 'opacity-65' : ''}>
                        <SimStatusBadge
                          status={simStatus}
                          daysRemaining={battery.sim.daysRemaining}
                        />
                      </div>
                    </td>

                    {/* Last Seen */}
                    <td className="py-2.5 px-3 tabular-nums">
                      <div
                        className={`text-[12px] ${
                          isOffline ? 'text-[#64748B]' : 'text-[#101B2D]'
                        }`}
                      >
                        {formatRelativeTime(battery.lastSeenIso, DEMO_REFERENCE_NOW_ISO)}
                      </div>
                      <div className="text-[10.5px] text-[#8492A6]">
                        {formatDateTimeIST(battery.lastSeenIso)}
                      </div>
                    </td>

                    {/* Action */}
                    <td className="py-2.5 pl-3 pr-5 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectBattery(battery.id);
                        }}
                        className="px-2.5 py-1 rounded-md text-[12px] font-medium text-[#536278] group-hover:text-[#356AE6] group-hover:bg-[#EFF4FF] transition-colors cursor-pointer"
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

      {/* Compact Pagination */}
      <div className="px-5 py-2.5 border-t border-[#EFF2F7] bg-[#FAFBFD] flex items-center justify-between text-[11.5px] text-[#8492A6]">
        <span className="tabular-nums">
          Page <strong className="text-[#101B2D] font-medium">{safePage}</strong> of{' '}
          <strong className="text-[#101B2D] font-medium">{totalPages}</strong> · {sorted.length}{' '}
          packs
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-[#536278] hover:text-[#101B2D] hover:bg-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Prev
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-[#536278] hover:text-[#101B2D] hover:bg-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
