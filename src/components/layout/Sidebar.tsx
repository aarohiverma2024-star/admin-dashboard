import {
  Activity,
  AlertTriangle,
  BatteryCharging,
  ChevronLeft,
  ChevronRight,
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
    <div className="flex flex-col h-full bg-[#0B1220] text-slate-400 select-none">
      {/* Compact Brand Header (52px) */}
      <div
        className={`h-[52px] flex items-center border-b border-white/[0.06] shrink-0 ${
          isCompact ? 'justify-center px-2' : 'justify-between px-3.5'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-md bg-[#356AE6] flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4 text-white" strokeWidth={2.2} />
          </div>
          {!isCompact && (
            <div className="min-w-0 leading-tight">
              <div className="text-[12.5px] font-semibold text-white tracking-tight truncate">
                NMC Battery Pack
              </div>
              <div className="text-[10.5px] font-medium text-slate-400 truncate">
                Monitoring Admin
              </div>
            </div>
          )}
        </div>

        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Linear-style Navigation Sections */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-5">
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
                <div className="px-2.5 mb-1.5 text-[10px] font-medium uppercase tracking-[0.06em] text-slate-500">
                  {groupLabel}
                </div>
              )}
              <div className="space-y-0.5">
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
                      className={`group w-full flex items-center rounded-md transition-colors relative cursor-pointer ${
                        isCompact
                          ? 'justify-center p-2'
                          : 'justify-between px-2.5 py-[7px]'
                      } ${
                        isActive
                          ? 'bg-white/[0.08] text-white font-medium'
                          : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
                      }`}
                    >
                      {/* Restrained left accent bar on active item */}
                      {isActive && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r bg-[#356AE6]" />
                      )}

                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-[15px] h-[15px] shrink-0 transition-colors ${
                            isActive
                              ? 'text-[#60A5FA]'
                              : 'text-slate-500 group-hover:text-slate-300'
                          }`}
                          strokeWidth={1.85}
                        />
                        {!isCompact && (
                          <span className="text-[13px] truncate">{item.label}</span>
                        )}
                      </span>

                      {showBadge && !isCompact && (
                        <span
                          className={`px-1.5 py-0.2 text-[10.5px] font-medium rounded tabular-nums ${
                            isActive
                              ? 'bg-red-500/20 text-red-300'
                              : 'text-red-400/90 bg-red-500/10'
                          }`}
                        >
                          {activeAlertCount}
                        </span>
                      )}

                      {showBadge && isCompact && (
                        <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#EF4444]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Quiet Footer */}
      <div className="p-2 border-t border-white/[0.06] space-y-1 shrink-0">
        {!isCompact && (
          <div className="px-2.5 py-1.5 flex items-center justify-between text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400/80" />
              <span>Demo dataset</span>
            </span>
            <span className="font-mono text-[10px] text-slate-600">IST</span>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden lg:flex w-full items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-[12px] text-slate-500 hover:text-slate-200 hover:bg-white/[0.04] transition-colors cursor-pointer"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCompact ? (
            <ChevronRight className="w-3.5 h-3.5" />
          ) : (
            <>
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden lg:block shrink-0 h-screen sticky top-0 transition-[width] duration-200 ease-out border-r border-white/[0.06] ${
          collapsed ? 'w-[60px]' : 'w-[228px]'
        }`}
      >
        {renderNavContent(collapsed)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0B1220]/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative w-[240px] max-w-[82vw] h-full z-10 shadow-2xl">
            {renderNavContent(false)}
          </aside>
        </div>
      )}
    </>
  );
}
