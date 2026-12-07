import { useMemo, useRef, useState, useEffect } from 'react';
import {
  Bell,
  ChevronRight,
  Download,
  Menu,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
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
  overview: { title: 'Fleet Overview', breadcrumb: 'Overview' },
  inventory: { title: 'Battery Inventory', breadcrumb: 'Inventory' },
  customers: { title: 'Customers', breadcrumb: 'Customers' },
  'fleet-gps': { title: 'Fleet GPS Tracking', breadcrumb: 'Fleet GPS' },
  alerts: { title: 'Operational Alerts', breadcrumb: 'Alerts' },
  telemetry: { title: 'Fleet Telemetry', breadcrumb: 'Telemetry' },
  'event-log': { title: 'Event Log', breadcrumb: 'Event Log' },
  'sim-management': { title: 'SIM Management', breadcrumb: 'SIM Management' },
  settings: { title: 'Admin Settings', breadcrumb: 'Settings' },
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
    <header className="h-16 bg-white border-b border-[#E4E9F1] sticky top-0 z-30 px-4 lg:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile trigger + Breadcrumb & Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-1 rounded-lg text-[#5B6B82] hover:text-[#172338] hover:bg-slate-100"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#8795A8]">
            <span>NMC Fleet</span>
            <ChevronRight className="w-3 h-3" />
            <span className="text-[#5B6B82]">{routeInfo.breadcrumb}</span>
          </div>
          <h1 className="text-base sm:text-lg font-semibold text-[#172338] leading-tight truncate">
            {routeInfo.title}
          </h1>
        </div>
      </div>

      {/* Right: Global Search + Role Indicator + Export + Notifications + Profile */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Global search with quick-jump dropdown */}
        <div ref={searchRef} className="relative hidden md:block w-64 xl:w-80">
          <Search className="w-4 h-4 text-[#8795A8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={globalSearch}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => onGlobalSearchChange(e.target.value)}
            placeholder="Search battery ID or customer..."
            className="w-full h-9 pl-9 pr-8 rounded-lg bg-[#F5F7FA] border border-[#E4E9F1] text-sm text-[#172338] placeholder:text-[#8795A8] focus:outline-none focus:bg-white focus:border-[#356AE6] focus:ring-2 focus:ring-[#356AE6]/15 transition-all"
          />
          {globalSearch && (
            <button
              type="button"
              onClick={() => onGlobalSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8795A8] hover:text-[#172338]"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {searchFocused && globalSearch.trim().length > 0 && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white border border-[#E4E9F1] rounded-xl shadow-lg overflow-hidden z-50">
              {quickResults.length === 0 ? (
                <div className="p-3 text-xs text-[#5B6B82] text-center">
                  No matching batteries or customers
                </div>
              ) : (
                <div className="divide-y divide-[#F1F4F9]">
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
                        className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-[#F5F7FA] text-left transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold font-mono text-[#172338]">
                              {b.id}
                            </span>
                            <span className="text-xs text-[#5B6B82] truncate">
                              {b.customerEmail ?? 'Unassigned'}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#8795A8] mt-0.5 tabular-nums">
                            SOC {b.soc}% · {b.terminalVoltage.toFixed(1)} V · {b.location.city}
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

        {/* Admin access badge */}
        <div
          className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#EFF4FF] border border-[#D4E2FF] text-xs font-medium text-[#2958C7]"
          title="Full fleet visibility enabled (Admin role)"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Admin · Full Fleet</span>
        </div>

        {/* Export CSV action */}
        <button
          type="button"
          onClick={onExportCsv}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-white border border-[#E4E9F1] text-xs sm:text-[13px] font-medium text-[#172338] hover:bg-[#F5F7FA] hover:border-slate-300 transition-colors cursor-pointer"
          title="Export current fleet inventory to CSV"
        >
          <Download className="w-3.5 h-3.5 text-[#5B6B82]" />
          <span className="hidden sm:inline">Export CSV</span>
        </button>

        {/* Notifications bell */}
        <button
          type="button"
          onClick={onToggleNotifications}
          className={`relative p-2 rounded-lg border transition-colors cursor-pointer ${
            notificationsOpen
              ? 'bg-[#EFF4FF] border-[#356AE6] text-[#356AE6]'
              : 'bg-white border-[#E4E9F1] text-[#5B6B82] hover:bg-[#F5F7FA] hover:text-[#172338]'
          }`}
          aria-label="Toggle notifications"
        >
          <Bell className="w-4 h-4" />
          {unreadAlertCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
              {unreadAlertCount > 99 ? '99+' : unreadAlertCount}
            </span>
          )}
        </button>

        {/* Admin profile (opens Auth & Session modal) */}
        <button
          type="button"
          onClick={onOpenAuthModal}
          className="flex items-center gap-2 pl-2 border-l border-[#E4E9F1] hover:opacity-85 transition-opacity cursor-pointer text-left"
          title="Account security & Supabase session"
        >
          <div className="w-8 h-8 rounded-full bg-[#101B2D] text-white text-xs font-semibold flex items-center justify-center">
            AV
          </div>
          <div className="hidden 2xl:block leading-tight">
            <div className="text-xs font-semibold text-[#101B2D]">Fleet Admin</div>
            <div className="text-[11px] text-[#8795A8]">ops@nmcfleet.in</div>
          </div>
        </button>
      </div>
    </header>
  );
}
