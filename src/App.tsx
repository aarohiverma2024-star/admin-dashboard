import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  AdminSettings,
  AlertItem,
  AssignmentAuditEntry,
  BatteryEvent,
  BatteryPack,
  BatteryStatus,
  CustomerAccount,
  NavRoute,
} from './types/battery';
import {
  DEFAULT_ADMIN_SETTINGS,
  DEMO_REFERENCE_NOW_ISO,
  generateInitialEvents,
  generateInitialFleet,
  INITIAL_ASSIGNMENT_AUDIT,
  INITIAL_CUSTOMERS,
} from './data/mockFleet';
import { getEffectiveStatus, getSimStatus } from './utils/formatters';
import { exportBatteriesToCsv } from './utils/exportCsv';
import { AppLayout } from './components/layout/AppLayout';
import { OverviewPage } from './pages/OverviewPage';
import { CustomersPage } from './pages/CustomersPage';
import { FleetGpsPage } from './pages/FleetGpsPage';
import { AlertsPage } from './pages/AlertsPage';
import { TelemetryPage } from './pages/TelemetryPage';
import { EventLogPage } from './pages/EventLogPage';
import { SimManagementPage } from './pages/SimManagementPage';
import { SettingsPage } from './pages/SettingsPage';
import { AuthModal } from './components/auth/AuthModal';
import { InventoryTable } from './components/inventory/InventoryTable';
import {
  DEFAULT_FILTERS,
  InventoryFilterState,
} from './components/inventory/SearchFilters';
import { BatteryDetailDrawer } from './components/detail/BatteryDetailDrawer';
import { AssignmentModal } from './components/modals/AssignmentModal';

const STORAGE_KEYS = {
  batteries: 'nmc_admin_batteries_v1',
  customers: 'nmc_admin_customers_v1',
  settings: 'nmc_admin_settings_v1',
  audit: 'nmc_admin_audit_v1',
  events: 'nmc_admin_events_v1',
  ackAlerts: 'nmc_admin_ack_alerts_v1',
};

function loadJson<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback();
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

export default function App() {
  const [activeRoute, setActiveRoute] = useState<NavRoute>('overview');
  const [globalSearch, setGlobalSearch] = useState('');

  const [batteries, setBatteries] = useState<BatteryPack[]>(() =>
    loadJson(STORAGE_KEYS.batteries, generateInitialFleet)
  );
  const [customers, setCustomers] = useState<CustomerAccount[]>(() =>
    loadJson(STORAGE_KEYS.customers, () => INITIAL_CUSTOMERS)
  );
  const [settings, setSettings] = useState<AdminSettings>(() => {
    const loaded = loadJson(STORAGE_KEYS.settings, () => DEFAULT_ADMIN_SETTINGS);
    return {
      ...DEFAULT_ADMIN_SETTINGS,
      ...loaded,
      notifications: {
        ...DEFAULT_ADMIN_SETTINGS.notifications,
        ...(loaded.notifications ?? {}),
      },
    };
  });
  const [auditLog, setAuditLog] = useState<AssignmentAuditEntry[]>(() =>
    loadJson(STORAGE_KEYS.audit, () => INITIAL_ASSIGNMENT_AUDIT)
  );
  const [events, setEvents] = useState<BatteryEvent[]>(() =>
    loadJson(STORAGE_KEYS.events, () => generateInitialEvents(generateInitialFleet()))
  );
  const [acknowledgedIds, setAcknowledgedIds] = useState<string[]>(() =>
    loadJson(STORAGE_KEYS.ackAlerts, () => [])
  );

  const [filters, setFilters] = useState<InventoryFilterState>(DEFAULT_FILTERS);
  const [selectedBatteryId, setSelectedBatteryId] = useState<string | null>(null);
  const [assigningBattery, setAssigningBattery] = useState<BatteryPack | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [lastUpdatedIso, setLastUpdatedIso] = useState<string>(DEMO_REFERENCE_NOW_ISO);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Persist changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.batteries, JSON.stringify(batteries));
    } catch {
      // ignore storage quota errors
    }
  }, [batteries]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.customers, JSON.stringify(customers));
    } catch {
      // ignore
    }
  }, [customers]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.audit, JSON.stringify(auditLog));
    } catch {
      // ignore
    }
  }, [auditLog]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.events, JSON.stringify(events));
    } catch {
      // ignore
    }
  }, [events]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ackAlerts, JSON.stringify(acknowledgedIds));
    } catch {
      // ignore
    }
  }, [acknowledgedIds]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 3400);
  };

  // Derive operational alerts dynamically from fleet + thresholds
  const alerts = useMemo<AlertItem[]>(() => {
    const items: AlertItem[] = [];
    const ackSet = new Set(acknowledgedIds);

    for (const b of batteries) {
      const status = getEffectiveStatus(b, settings.lowBatteryThresholdPct);
      const simStatus = getSimStatus(b.sim.daysRemaining, settings.simWarningDays);

      if (status === 'fault') {
        const id = `alert-fault-${b.id}`;
        items.push({
          id,
          batteryId: b.id,
          category: 'fault',
          severity: 'critical',
          title: b.faultCode ? `BMS Fault (${b.faultCode})` : 'Active BMS Fault',
          description:
            b.faultMessage ?? 'BMS or sensor fault reported by Daly controller.',
          timestampIso: b.lastUpdatedIso,
          acknowledged: ackSet.has(id),
        });
      }

      if (simStatus === 'expired' || simStatus === 'due_soon') {
        const id = `alert-sim-${b.id}`;
        items.push({
          id,
          batteryId: b.id,
          category: 'sim',
          severity: simStatus === 'expired' ? 'critical' : 'warning',
          title:
            simStatus === 'expired'
              ? 'SIM Plan Expired'
              : `SIM Recharge Due in ${b.sim.daysRemaining}d`,
          description: `${b.sim.carrier} · Recharge needed to avoid telemetry loss.`,
          timestampIso: b.lastUpdatedIso,
          acknowledged: ackSet.has(id),
        });
      }

      if (status === 'offline') {
        const id = `alert-offline-${b.id}`;
        items.push({
          id,
          batteryId: b.id,
          category: 'offline',
          severity: 'warning',
          title: 'Battery Offline (>10 min)',
          description: `No telemetry received since last report. Last-known SOC ${b.soc}%.`,
          timestampIso: b.lastSeenIso,
          acknowledged: ackSet.has(id),
        });
      }

      if (status === 'low') {
        const id = `alert-low-${b.id}`;
        items.push({
          id,
          batteryId: b.id,
          category: 'low_soc',
          severity: 'warning',
          title: `Low Battery SOC (${b.soc}%)`,
          description: `SOC is below configured ${settings.lowBatteryThresholdPct}% threshold.`,
          timestampIso: b.lastUpdatedIso,
          acknowledged: ackSet.has(id),
        });
      }
    }

    // Sort critical first, then unacknowledged first
    return items.sort((a, b) => {
      if (a.acknowledged !== b.acknowledged) return a.acknowledged ? 1 : -1;
      if (a.severity !== b.severity) return a.severity === 'critical' ? -1 : 1;
      return new Date(b.timestampIso).getTime() - new Date(a.timestampIso).getTime();
    });
  }, [batteries, settings, acknowledgedIds]);

  const selectedBattery = useMemo(
    () => batteries.find((b) => b.id === selectedBatteryId) ?? null,
    [batteries, selectedBatteryId]
  );

  const handleConfirmAssignment = (
    batteryId: string,
    target: { id: string | null; name: string | null; email: string | null }
  ) => {
    const nowIso = new Date().toISOString();
    const existingPack = batteries.find((b) => b.id === batteryId);
    if (!existingPack) return;

    const prevEmail = existingPack.customerEmail ?? 'Unassigned';
    const nextEmail = target.email ?? 'Unassigned';
    const action: AssignmentAuditEntry['action'] =
      target.email === null
        ? 'Unassigned'
        : existingPack.customerEmail === null
        ? 'Assigned'
        : 'Reassigned';

    // If a brand-new custom email was entered, add to customer directory
    if (
      target.email &&
      !customers.some((c) => c.email.toLowerCase() === target.email!.toLowerCase())
    ) {
      setCustomers((prev) => [
        {
          id: target.id ?? `cust-${Date.now()}`,
          name: target.name ?? target.email!.split('@')[0],
          email: target.email!,
          company: 'Fleet Customer',
          city: existingPack.location.city,
          phone: '—',
          createdAtIso: nowIso,
        },
        ...prev,
      ]);
    }

    // Update battery immediately (revoking previous customer's simulated access)
    setBatteries((prev) =>
      prev.map((b) =>
        b.id === batteryId
          ? {
              ...b,
              customerId: target.id,
              customerName: target.name,
              customerEmail: target.email,
              lastUpdatedIso: nowIso,
            }
          : b
      )
    );

    // Record audit entry
    const auditEntry: AssignmentAuditEntry = {
      id: `aud-${Date.now()}`,
      batteryId,
      previousCustomer: prevEmail,
      newCustomer: nextEmail,
      timestampIso: nowIso,
      action,
      performedBy: 'Admin (Fleet Ops)',
    };
    setAuditLog((prev) => [auditEntry, ...prev]);

    // Record event log entry
    const evt: BatteryEvent = {
      id: `evt-${Date.now()}`,
      batteryId,
      timestampIso: nowIso,
      type: 'assignment_changed',
      severity: 'info',
      description: `${action}: ${prevEmail} → ${nextEmail}.`,
    };
    setEvents((prev) => [evt, ...prev]);
    setLastUpdatedIso(nowIso);

    showToast(`${batteryId} ${action.toLowerCase()} (${nextEmail})`);
  };

  const handleAcknowledgeAlert = (alertId: string) => {
    setAcknowledgedIds((prev) => (prev.includes(alertId) ? prev : [...prev, alertId]));
  };

  const handleAcknowledgeAllAlerts = () => {
    setAcknowledgedIds(alerts.map((a) => a.id));
    showToast('All active alerts acknowledged');
  };

  const handleExportCsv = () => {
    exportBatteriesToCsv(
      batteries,
      settings.lowBatteryThresholdPct,
      settings.simWarningDays
    );
    showToast(`Exported ${batteries.length} batteries to CSV`);
  };

  const handleResetDemoData = () => {
    const freshFleet = generateInitialFleet();
    setBatteries(freshFleet);
    setCustomers(INITIAL_CUSTOMERS);
    setSettings(DEFAULT_ADMIN_SETTINGS);
    setAuditLog(INITIAL_ASSIGNMENT_AUDIT);
    setEvents(generateInitialEvents(freshFleet));
    setAcknowledgedIds([]);
    setFilters(DEFAULT_FILTERS);
    setLastUpdatedIso(DEMO_REFERENCE_NOW_ISO);
    Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
    showToast('Demo fleet data reset to defaults');
  };

  const handleQuickFilterStatus = (status: BatteryStatus) => {
    setFilters({ ...DEFAULT_FILTERS, status });
    setActiveRoute('inventory');
  };

  const handleQuickFilterSimDue = () => {
    setFilters({ ...DEFAULT_FILTERS, simStatus: 'due_soon' });
    setActiveRoute('inventory');
  };

  return (
    <AppLayout
      activeRoute={activeRoute}
      onNavigate={setActiveRoute}
      globalSearch={globalSearch}
      onGlobalSearchChange={(val) => {
        setGlobalSearch(val);
        if (activeRoute === 'inventory') {
          setFilters((prev) => ({ ...prev, search: val }));
        }
      }}
      batteries={batteries}
      lowThresholdPct={settings.lowBatteryThresholdPct}
      onSelectBattery={(id) => setSelectedBatteryId(id)}
      onExportCsv={handleExportCsv}
      alerts={alerts}
      onAcknowledgeAlert={handleAcknowledgeAlert}
      onAcknowledgeAllAlerts={handleAcknowledgeAllAlerts}
      onOpenAuthModal={() => setAuthModalOpen(true)}
    >
      {activeRoute === 'overview' && (
        <OverviewPage
          batteries={batteries}
          customers={customers}
          settings={settings}
          lastUpdatedIso={lastUpdatedIso}
          filters={filters}
          onFiltersChange={setFilters}
          onClearFilters={() => setFilters(DEFAULT_FILTERS)}
          onSelectBattery={setSelectedBatteryId}
          onAssignCustomer={setAssigningBattery}
          selectedBatteryId={selectedBatteryId}
          onReviewAlerts={() => setActiveRoute('alerts')}
          onQuickFilterStatus={handleQuickFilterStatus}
          onQuickFilterSimDue={handleQuickFilterSimDue}
        />
      )}

      {activeRoute === 'inventory' && (
        <InventoryTable
          batteries={batteries}
          customers={customers}
          lowThresholdPct={settings.lowBatteryThresholdPct}
          simWarningDays={settings.simWarningDays}
          filters={filters}
          onFiltersChange={setFilters}
          onClearFilters={() => setFilters(DEFAULT_FILTERS)}
          onSelectBattery={setSelectedBatteryId}
          onAssignCustomer={setAssigningBattery}
          selectedBatteryId={selectedBatteryId}
          pageSize={12}
          title="Battery Inventory"
          lastUpdatedIso={lastUpdatedIso}
        />
      )}

      {activeRoute === 'customers' && (
        <CustomersPage
          customers={customers}
          batteries={batteries}
          auditLog={auditLog}
          lastUpdatedIso={lastUpdatedIso}
          onSelectBattery={setSelectedBatteryId}
          onFilterCustomerInInventory={(email) => {
            setFilters({ ...DEFAULT_FILTERS, customer: email });
            setActiveRoute('inventory');
          }}
        />
      )}

      {activeRoute === 'fleet-gps' && (
        <FleetGpsPage
          batteries={batteries}
          lowThresholdPct={settings.lowBatteryThresholdPct}
          lastUpdatedIso={lastUpdatedIso}
          onSelectBattery={setSelectedBatteryId}
        />
      )}

      {activeRoute === 'alerts' && (
        <AlertsPage
          alerts={alerts}
          lastUpdatedIso={lastUpdatedIso}
          onSelectBattery={setSelectedBatteryId}
          onAcknowledgeAlert={handleAcknowledgeAlert}
          onAcknowledgeAll={handleAcknowledgeAllAlerts}
        />
      )}

      {activeRoute === 'telemetry' && (
        <TelemetryPage
          batteries={batteries}
          lowThresholdPct={settings.lowBatteryThresholdPct}
          lastUpdatedIso={lastUpdatedIso}
          onSelectBattery={setSelectedBatteryId}
        />
      )}

      {activeRoute === 'event-log' && (
        <EventLogPage
          events={events}
          lastUpdatedIso={lastUpdatedIso}
          onSelectBattery={setSelectedBatteryId}
        />
      )}

      {activeRoute === 'sim-management' && (
        <SimManagementPage
          batteries={batteries}
          simWarningDays={settings.simWarningDays}
          lastUpdatedIso={lastUpdatedIso}
          onSelectBattery={setSelectedBatteryId}
        />
      )}

      {activeRoute === 'settings' && (
        <SettingsPage
          settings={settings}
          onUpdateSettings={(next) => {
            setSettings(next);
            setLastUpdatedIso(new Date().toISOString());
          }}
          onResetDemoData={handleResetDemoData}
          onOpenAuthModal={() => setAuthModalOpen(true)}
          lastUpdatedIso={lastUpdatedIso}
        />
      )}

      {/* Auth & Session Modal */}
      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />

      {/* Right-side Battery Detail Drawer */}
      <BatteryDetailDrawer
        battery={selectedBattery}
        events={events}
        lowThresholdPct={settings.lowBatteryThresholdPct}
        simWarningDays={settings.simWarningDays}
        onClose={() => setSelectedBatteryId(null)}
        onOpenAssignment={(pack) => setAssigningBattery(pack)}
      />

      {/* Customer Assignment / Reassignment Modal */}
      <AssignmentModal
        battery={assigningBattery}
        customers={customers}
        onClose={() => setAssigningBattery(null)}
        onConfirmChange={handleConfirmAssignment}
      />

      {/* Subtle Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-[70] flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D1626] text-white text-xs font-medium shadow-lg border border-white/10">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </AppLayout>
  );
}
