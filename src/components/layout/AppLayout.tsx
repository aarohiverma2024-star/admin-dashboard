import { ReactNode, useState } from 'react';
import { AlertItem, BatteryPack, NavRoute } from '../../types/battery';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { NotificationPanel } from './NotificationPanel';

interface AppLayoutProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  globalSearch: string;
  onGlobalSearchChange: (val: string) => void;
  batteries: BatteryPack[];
  lowThresholdPct: number;
  onSelectBattery: (batteryId: string) => void;
  onExportCsv: () => void;
  alerts: AlertItem[];
  onAcknowledgeAlert: (alertId: string) => void;
  onAcknowledgeAllAlerts: () => void;
  onOpenAuthModal: () => void;
  children: ReactNode;
}

export function AppLayout({
  activeRoute,
  onNavigate,
  globalSearch,
  onGlobalSearchChange,
  batteries,
  lowThresholdPct,
  onSelectBattery,
  onExportCsv,
  alerts,
  onAcknowledgeAlert,
  onAcknowledgeAllAlerts,
  onOpenAuthModal,
  children,
}: AppLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const activeAlertCount = alerts.filter((a) => !a.acknowledged).length;

  return (
    <div className="min-h-screen flex bg-[#F5F7FA] text-[#172338]">
      <Sidebar
        activeRoute={activeRoute}
        onNavigate={onNavigate}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        activeAlertCount={activeAlertCount}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar
          activeRoute={activeRoute}
          globalSearch={globalSearch}
          onGlobalSearchChange={onGlobalSearchChange}
          batteries={batteries}
          lowThresholdPct={lowThresholdPct}
          onSelectBattery={onSelectBattery}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onExportCsv={onExportCsv}
          unreadAlertCount={activeAlertCount}
          notificationsOpen={notificationsOpen}
          onToggleNotifications={() => setNotificationsOpen((prev) => !prev)}
          onOpenAuthModal={onOpenAuthModal}
        />

        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      <NotificationPanel
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        alerts={alerts}
        onSelectBattery={onSelectBattery}
        onAcknowledgeAlert={onAcknowledgeAlert}
        onAcknowledgeAll={onAcknowledgeAllAlerts}
        onViewAllAlerts={() => onNavigate('alerts')}
      />
    </div>
  );
}
