import { RotateCcw, Search } from 'lucide-react';
import { BatteryStatus, CustomerAccount, SimStatus } from '../../types/battery';

export interface InventoryFilterState {
  search: string;
  status: BatteryStatus | 'all';
  customer: string;
  simStatus: SimStatus | 'all';
  location: string;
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
    <div className="px-5 py-2.5 border-b border-[#EFF2F7] bg-white flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="w-3.5 h-3.5 text-[#8492A6] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Filter by ID, nickname or customer..."
            className="w-full h-8 pl-8 pr-3 rounded-md bg-[#F4F6FA] border border-transparent text-[12.5px] text-[#101B2D] placeholder:text-[#8492A6] focus:outline-none focus:bg-white focus:border-[#356AE6]/50 transition-all"
          />
        </div>

        {/* Status */}
        <select
          aria-label="Filter by battery status"
          value={filters.status}
          onChange={(e) =>
            onChange({ ...filters, status: e.target.value as BatteryStatus | 'all' })
          }
          className="h-8 px-2.5 rounded-md bg-white border border-[#E6EAF0] text-[12px] text-[#536278] hover:border-slate-300 focus:outline-none focus:border-[#356AE6]"
        >
          <option value="all">Status: All</option>
          <option value="charging">Charging</option>
          <option value="discharging">Discharging</option>
          <option value="idle">Idle</option>
          <option value="low">Low</option>
          <option value="fault">Fault</option>
          <option value="offline">Offline</option>
        </select>

        {/* Customer */}
        <select
          aria-label="Filter by customer"
          value={filters.customer}
          onChange={(e) => onChange({ ...filters, customer: e.target.value })}
          className="h-8 px-2.5 rounded-md bg-white border border-[#E6EAF0] text-[12px] text-[#536278] hover:border-slate-300 focus:outline-none focus:border-[#356AE6] max-w-[180px]"
        >
          <option value="all">Customer: All</option>
          <option value="unassigned">Unassigned</option>
          {customers.map((c) => (
            <option key={c.id} value={c.email}>
              {c.name}
            </option>
          ))}
        </select>

        {/* SIM */}
        <select
          aria-label="Filter by SIM status"
          value={filters.simStatus}
          onChange={(e) =>
            onChange({ ...filters, simStatus: e.target.value as SimStatus | 'all' })
          }
          className="h-8 px-2.5 rounded-md bg-white border border-[#E6EAF0] text-[12px] text-[#536278] hover:border-slate-300 focus:outline-none focus:border-[#356AE6]"
        >
          <option value="all">SIM: All</option>
          <option value="active">Active</option>
          <option value="due_soon">Due soon</option>
          <option value="expired">Expired</option>
        </select>

        {/* Location */}
        <select
          aria-label="Filter by location"
          value={filters.location}
          onChange={(e) => onChange({ ...filters, location: e.target.value })}
          className="h-8 px-2.5 rounded-md bg-white border border-[#E6EAF0] text-[12px] text-[#536278] hover:border-slate-300 focus:outline-none focus:border-[#356AE6]"
        >
          <option value="all">City: All</option>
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
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md text-[12px] font-medium text-[#536278] hover:text-[#101B2D] hover:bg-[#F4F6FA] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        )}
      </div>

      <span className="text-[11.5px] text-[#8492A6] tabular-nums shrink-0">
        {resultCount} of {totalCount}
      </span>
    </div>
  );
}
