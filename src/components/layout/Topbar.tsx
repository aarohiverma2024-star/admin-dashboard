import { useMemo, useRef, useState, useEffect } from 'react';
import { Bell, ChevronRight, Download, Menu, Search, X } from 'lucide-react';
import { BatteryPack, NavRoute } from '../../types/battery';
import { getEffectiveStatus } from '../../utils/formatters';
import { StatusBadge } from '../common/StatusBadge';

interface TopbarProps {
  activeRoute: NavRoute;
  globalSearch: string;
  onGlobalSearchChange: (val: string) => void;
  batteries: BatteryPack[];
  lowThresholdPct: number;
  onSelectBattery: (batteryId: string) => void;
  onOpenMobileMenu: () => void;
  onExportCsv: () => void;
  unreadAlertCount: number;
  notificationsOpen: boolean;
  onToggleNotifications: () => void;
  onOpenAuthModal: () => void;
}

const ROUTE_TITLES: Record<NavRoute, { title: string; breadcrumb: string }> = {
  overview: { title: 'Fleet Intelligence', breadcrumb: 'Overview' },
  inventory: { title: 'Battery Inventory', breadcrumb: 'Inventory' },
  customers: { title: 'Customers', breadcrumb: 'Customers' },
  'fleet-gps': { title: 'Fleet GPS', breadcrumb: 'Fleet GPS' },
  alerts: { title: 'Alerts', breadcrumb: 'Alerts' },
  telemetry: { title: 'Telemetry', breadcrumb: 'Telemetry' },
  'event-log': { title: 'Event Log', breadcrumb: 'Event Log' },
  'sim-management': { title: 'SIM Management', breadcrumb: 'SIM Management' },
  settings: { title: 'Settings', breadcrumb: 'Settings' },
};

export function Topbar({
  activeRoute,
  globalSearch,
  onGlobalSearchChange,
  batteries,
  lowThresholdPct,
  onSelectBattery,
  onOpenMobileMenu,
  onExportCsv,
  unreadAlertCount,
  notificationsOpen,
  onToggleNotifications,
  onOpenAuthModal,
}: TopbarProps) {
  const [searchFocused, setSearchFocused] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const quickResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    return batteries
      .filter(
        (b) =>
          b.id.toLowerCase().includes(q) ||
          b.nickname.toLowerCase().includes(q) ||
          (b.customerName?.toLowerCase().includes(q) ?? false) ||
          (b.customerEmail?.toLowerCase().includes(q) ?? false)
      )
      .slice(0, 6);
  }, [batteries, globalSearch]);

  const routeInfo = ROUTE_TITLES[activeRoute];

  return (
    <header className="h-[52px] bg-[#0B1220]/80 backdrop-blur-md border-b border-white/[0.06] sticky top-0 z-30 px-4 lg:px-7 flex items-center justify-between gap-4">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-1.5 -ml-1 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.06]"
          aria-label="Open navigation"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1.5 text-[13px] min-w-0">
          <span className="text-slate-500 hidden sm:inline">NMC Fleet</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-600 hidden sm:inline shrink-0" />
          <span className="font-semibold text-white truncate">{routeInfo.title}</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div ref={searchRef} className="relative hidden md:block w-56 xl:w-72">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={globalSearch}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => onGlobalSearchChange(e.target.value)}
            placeholder="Search battery or customer..."
            className="w-full h-8 pl-8 pr-7 rounded-md bg-white/[0.05] border border-white/[0.07] text-[12.5px] text-white placeholder:text-slate-500 focus:outline-none focus:bg-white/[0.08] focus:border-[#356AE6]/70 transition-all"
          />
          {globalSearch && (
            <button
              type="button"
              onClick={() => onGlobalSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              aria-label="Clear search"
            >
              <X className="w-3 h-3" />
            </button>
          )}

          {searchFocused && globalSearch.trim().length > 0 && (
            <div className="animate-popover-in absolute left-0 right-0 mt-1.5 bg-[#0E1420] border border-white/[0.1] rounded-lg shadow-2xl overflow-hidden z-50">
              {quickResults.length === 0 ? (
                <div className="p-3 text-xs text-slate-500 text-center">
                  No matching batteries or customers
                </div>
              ) : (
                <div className="divide-y divide-white/[0.05]">
                  {quickResults.map((b) => {
                    const status = getEffectiveStatus(b, lowThresholdPct);
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          onSelectBattery(b.id);
                          setSearchFocused(false);
                        }}
                        className="w-full px-3 py-2 flex items-center justify-between hover:bg-white/[0.05] text-left transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold font-mono text-white">
                              {b.id}
                            </span>
                            <span className="text-[11.5px] text-slate-400 truncate">
                              {b.customerEmail ?? 'Unassigned'}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            {b.soc}% · {b.terminalVoltage.toFixed(1)} V · {b.location.city}
                          </div>
                        </div>
                        <StatusBadge status={status} />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <span
          className="hidden xl:inline-flex items-center px-2 py-1 rounded-md bg-white/[0.05] border border-white/[0.06] text-[11px] font-medium text-slate-300"
          title="Admin Full Fleet Access"
        >
          Admin · Full Fleet
        </span>

        <button
          type="button"
          onClick={onExportCsv}
          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-[12.5px] font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
          title="Export fleet inventory CSV"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Export</span>
        </button>

        <button
          type="button"
          onClick={onToggleNotifications}
          className={`relative p-1.5 rounded-md transition-colors cursor-pointer ${
            notificationsOpen
              ? 'bg-[#356AE6]/20 text-[#60A5FA]'
              : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
          }`}
          aria-label="Toggle notifications"
        >
          <Bell className="w-4 h-4" />
          {unreadAlertCount > 0 && (
            <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-[#EF4444] ring-2 ring-[#0B1220]" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenAuthModal}
          className="flex items-center gap-2 pl-2 ml-0.5 border-l border-white/[0.08] hover:opacity-85 transition-opacity cursor-pointer"
          title="Admin Profile & Session Security"
        >
          <div className="w-7 h-7 rounded-full bg-[#356AE6] text-white text-[11px] font-semibold flex items-center justify-center">
            AV
          </div>
        </button>
      </div>
    </header>
  );
}
