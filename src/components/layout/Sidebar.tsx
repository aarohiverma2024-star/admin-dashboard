import {
  Activity,
  AlertTriangle,
  BatteryCharging,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FileText,
  LayoutDashboard,
  MapPin,
  Settings,
  Smartphone,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { NavRoute } from '../../types/battery';

interface SidebarProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  activeAlertCount: number;
}

const NAV_ITEMS: Array<{
  id: NavRoute;
  label: string;
  icon: typeof LayoutDashboard;
  section: 'core' | 'operations' | 'system';
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, section: 'core' },
  { id: 'inventory', label: 'Battery Inventory', icon: BatteryCharging, section: 'core' },
  { id: 'customers', label: 'Customers', icon: Users, section: 'core' },
  { id: 'fleet-gps', label: 'Fleet GPS', icon: MapPin, section: 'operations' },
  { id: 'telemetry', label: 'Telemetry', icon: Activity, section: 'operations' },
  { id: 'alerts', label: 'Alerts', icon: AlertTriangle, section: 'operations' },
  { id: 'event-log', label: 'Event Log', icon: FileText, section: 'operations' },
  { id: 'sim-management', label: 'SIM Management', icon: Smartphone, section: 'system' },
  { id: 'settings', label: 'Settings', icon: Settings, section: 'system' },
];

export function Sidebar({
  activeRoute,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  activeAlertCount,
}: SidebarProps) {
  const renderNavContent = (isCompact: boolean) => (
    <div className="flex flex-col h-full bg-[#0D1626] text-slate-300 select-none">
      {/* Brand header */}
      <div
        className={`h-16 flex items-center border-b border-white/10 shrink-0 ${
          isCompact ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#356AE6] flex items-center justify-center shrink-0 shadow-sm">
            <Zap className="w-5 h-5 text-white" strokeWidth={2.2} />
          </div>
          {!isCompact && (
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white tracking-tight truncate">
                NMC Fleet
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                Battery Pack Admin
              </div>
            </div>
          )}
        </div>

        {/* Close on mobile */}
        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto py-4 px-2.5 space-y-5">
        {(['core', 'operations', 'system'] as const).map((group) => {
          const items = NAV_ITEMS.filter((i) => i.section === group);
          const groupLabel =
            group === 'core'
              ? 'Fleet Management'
              : group === 'operations'
              ? 'Monitoring'
              : 'Administration';

          return (
            <div key={group}>
              {!isCompact && (
                <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {groupLabel}
                </div>
              )}
              <div className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeRoute === item.id;
                  const showBadge = item.id === 'alerts' && activeAlertCount > 0;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={isCompact ? item.label : undefined}
                      onClick={() => {
                        onNavigate(item.id);
                        onCloseMobile();
                      }}
                      className={`w-full flex items-center rounded-lg transition-colors relative ${
                        isCompact
                          ? 'justify-center p-2.5'
                          : 'justify-between px-3 py-2.5'
                      } ${
                        isActive
                          ? 'bg-[#356AE6] text-white font-medium shadow-xs'
                          : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={`w-[18px] h-[18px] shrink-0 ${
                            isActive ? 'text-white' : 'text-slate-400'
                          }`}
                        />
                        {!isCompact && (
                          <span className="text-[13.5px] truncate">{item.label}</span>
                        )}
                      </span>

                      {showBadge && !isCompact && (
                        <span
                          className={`px-1.5 py-0.5 text-[11px] font-semibold rounded-full tabular-nums ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-red-500/20 text-red-300 border border-red-500/30'
                          }`}
                        >
                          {activeAlertCount}
                        </span>
                      )}

                      {showBadge && isCompact && (
                        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-[#0D1626]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Footer: demo indicator & collapse toggle */}
      <div className="p-3 border-t border-white/10 space-y-2 shrink-0">
        {!isCompact && (
          <div className="px-2.5 py-2 rounded-lg bg-white/[0.04] border border-white/10">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-200">
              <Cpu className="w-3.5 h-3.5 text-[#356AE6]" />
              <span>Illustrative Demo Mode</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
              Simulated Daly BMS &amp; GNSS data. No live hardware connected.
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden lg:flex w-full items-center justify-center gap-2 py-2 px-2.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-white/[0.07] transition-colors"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCompact ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <>
              <ChevronLeft className="w-4 h-4" />
              <span>Collapse sidebar</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={`hidden lg:block shrink-0 h-screen sticky top-0 transition-[width] duration-200 ease-out border-r border-[#1B2A44] ${
          collapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        {renderNavContent(collapsed)}
      </aside>

      {/* Mobile/tablet slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0D1626]/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative w-[264px] max-w-[85vw] h-full z-10 shadow-xl">
            {renderNavContent(false)}
          </aside>
        </div>
      )}
    </>
  );
}
