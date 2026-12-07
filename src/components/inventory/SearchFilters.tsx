import { RotateCcw, Search } from 'lucide-react';
import { BatteryStatus, CustomerAccount, SimStatus } from '../../types/battery';

export interface InventoryFilterState {
  search: string;
  status: BatteryStatus | 'all';
  customer: string; // 'all' | 'unassigned' | customerEmail
  simStatus: SimStatus | 'all';
  location: string; // 'all' | city
}

export const DEFAULT_FILTERS: InventoryFilterState = {
  search: '',
  status: 'all',
  customer: 'all',
  simStatus: 'all',
  location: 'all',
};

interface SearchFiltersProps {
  filters: InventoryFilterState;
  onChange: (next: InventoryFilterState) => void;
  onClear: () => void;
  customers: CustomerAccount[];
  locations: string[];
  resultCount: number;
  totalCount: number;
}

export function SearchFilters({
  filters,
  onChange,
  onClear,
  customers,
  locations,
  resultCount,
  totalCount,
}: SearchFiltersProps) {
  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.status !== 'all' ||
    filters.customer !== 'all' ||
    filters.simStatus !== 'all' ||
    filters.location !== 'all';

  return (
    <div className="p-4 border-b border-[#E4E9F1] bg-[#FAFBFD] space-y-3">
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Search */}
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#8795A8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Search Battery ID, nickname, or customer email..."
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-white border border-[#E4E9F1] text-sm text-[#172338] placeholder:text-[#8795A8] focus:outline-none focus:border-[#356AE6] focus:ring-2 focus:ring-[#356AE6]/15"
          />
        </div>

        {/* Status filter */}
        <select
          aria-label="Filter by battery status"
          value={filters.status}
          onChange={(e) =>
            onChange({ ...filters, status: e.target.value as BatteryStatus | 'all' })
          }
          className="h-9 px-3 rounded-lg bg-white border border-[#E4E9F1] text-xs sm:text-[13px] text-[#172338] focus:outline-none focus:border-[#356AE6]"
        >
          <option value="all">All statuses</option>
          <option value="charging">Charging</option>
          <option value="discharging">Discharging</option>
          <option value="idle">Idle</option>
          <option value="low">Low</option>
          <option value="fault">Fault</option>
          <option value="offline">Offline</option>
        </select>

        {/* Customer filter */}
        <select
          aria-label="Filter by customer"
          value={filters.customer}
          onChange={(e) => onChange({ ...filters, customer: e.target.value })}
          className="h-9 px-3 rounded-lg bg-white border border-[#E4E9F1] text-xs sm:text-[13px] text-[#172338] focus:outline-none focus:border-[#356AE6] max-w-[200px]"
        >
          <option value="all">All customers</option>
          <option value="unassigned">Unassigned only</option>
          {customers.map((c) => (
            <option key={c.id} value={c.email}>
              {c.name} ({c.city})
            </option>
          ))}
        </select>

        {/* SIM status filter */}
        <select
          aria-label="Filter by SIM status"
          value={filters.simStatus}
          onChange={(e) =>
            onChange({ ...filters, simStatus: e.target.value as SimStatus | 'all' })
          }
          className="h-9 px-3 rounded-lg bg-white border border-[#E4E9F1] text-xs sm:text-[13px] text-[#172338] focus:outline-none focus:border-[#356AE6]"
        >
          <option value="all">All SIM states</option>
          <option value="active">SIM Active</option>
          <option value="due_soon">SIM Recharge Due</option>
          <option value="expired">SIM Expired</option>
        </select>

        {/* Location filter */}
        <select
          aria-label="Filter by location"
          value={filters.location}
          onChange={(e) => onChange({ ...filters, location: e.target.value })}
          className="h-9 px-3 rounded-lg bg-white border border-[#E4E9F1] text-xs sm:text-[13px] text-[#172338] focus:outline-none focus:border-[#356AE6]"
        >
          <option value="all">All locations</option>
          {locations.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#E4E9F1] bg-white text-xs font-medium text-[#5B6B82] hover:text-[#172338] hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear filters
          </button>
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-[#5B6B82]">
        <span className="tabular-nums">
          Showing <strong className="text-[#172338]">{resultCount}</strong> of{' '}
          <strong className="text-[#172338]">{totalCount}</strong> batteries
        </span>
        <span className="text-[11px] text-[#8795A8]">
          Click any row to inspect Daly BMS telemetry, GPS &amp; events
        </span>
      </div>
    </div>
  );
}
