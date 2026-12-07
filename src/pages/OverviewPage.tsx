import {
  AlertOctagon,
  BatteryCharging,
  Layers,
  Smartphone,
  Wifi,
} from 'lucide-react';
import {
  AdminSettings,
  BatteryPack,
  BatteryStatus,
  CustomerAccount,
} from '../types/battery';
import { getEffectiveStatus, getSimStatus } from '../utils/formatters';
import { KPICard } from '../components/overview/KPICard';
import { AlertSummary } from '../components/overview/AlertSummary';
import { FleetAnalyticsRow } from '../components/overview/FleetAnalyticsRow';
import { FleetGpsMap } from '../components/maps/FleetGpsMap';
import { InventoryTable } from '../components/inventory/InventoryTable';
import { InventoryFilterState } from '../components/inventory/SearchFilters';

interface OverviewPageProps {
  batteries: BatteryPack[];
  customers: CustomerAccount[];
  settings: AdminSettings;
  lastUpdatedIso: string;
  filters: InventoryFilterState;
  onFiltersChange: (next: InventoryFilterState) => void;
  onClearFilters: () => void;
  onSelectBattery: (batteryId: string) => void;
  onAssignCustomer: (battery: BatteryPack) => void;
  selectedBatteryId: string | null;
  onReviewAlerts: () => void;
  onQuickFilterStatus: (status: BatteryStatus) => void;
  onQuickFilterSimDue: () => void;
}

export function OverviewPage({
  batteries,
  customers,
  settings,
  lastUpdatedIso,
  filters,
  onFiltersChange,
  onClearFilters,
  onSelectBattery,
  onAssignCustomer,
  selectedBatteryId,
  onReviewAlerts,
  onQuickFilterStatus,
  onQuickFilterSimDue,
}: OverviewPageProps) {
  const counts: Record<BatteryStatus, number> = {
    charging: 0,
    discharging: 0,
    idle: 0,
    low: 0,
    fault: 0,
    offline: 0,
  };

  let simDueCount = 0;

  for (const b of batteries) {
    const status = getEffectiveStatus(b, settings.lowBatteryThresholdPct);
    counts[status]++;
    const simStatus = getSimStatus(b.sim.daysRemaining, settings.simWarningDays);
    if (simStatus === 'due_soon' || simStatus === 'expired') {
      simDueCount++;
    }
  }

  const total = batteries.length;
  const offlineCount = counts.offline;
  const onlineCount = total - offlineCount;
  const reportingPct = total > 0 ? ((onlineCount / total) * 100).toFixed(1) : '0.0';

  return (
    <div className="space-y-5">
      {/* 5 Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <KPICard
          label="Total Batteries"
          value={total}
          description="Registered NMC packs"
          icon={Layers}
          accent="brand"
          lastUpdatedIso={lastUpdatedIso}
          onClick={onClearFilters}
        />
        <KPICard
          label="Online Batteries"
          value={onlineCount}
          subBadge={`${reportingPct}%`}
          description={`${offlineCount} offline (>10 min)`}
          icon={Wifi}
          accent="blue"
          lastUpdatedIso={lastUpdatedIso}
        />
        <KPICard
          label="Charging Batteries"
          value={counts.charging}
          description="Positive current active"
          icon={BatteryCharging}
          accent="green"
          lastUpdatedIso={lastUpdatedIso}
          onClick={() => onQuickFilterStatus('charging')}
        />
        <KPICard
          label="Fault Batteries"
          value={counts.fault}
          description="Active BMS / sensor faults"
          icon={AlertOctagon}
          accent="red"
          lastUpdatedIso={lastUpdatedIso}
          onClick={() => onQuickFilterStatus('fault')}
        />
        <KPICard
          label="SIM Recharge Due"
          value={simDueCount}
          description={`Within ${settings.simWarningDays} days`}
          icon={Smartphone}
          accent="amber"
          lastUpdatedIso={lastUpdatedIso}
          onClick={onQuickFilterSimDue}
        />
      </div>

      {/* Operational Alerts Strip */}
      <AlertSummary
        faultCount={counts.fault}
        simDueCount={simDueCount}
        offlineCount={offlineCount}
        simWarningDays={settings.simWarningDays}
        lastUpdatedIso={lastUpdatedIso}
        onReviewAlerts={onReviewAlerts}
        onFilterFaults={() => onQuickFilterStatus('fault')}
        onFilterSimDue={onQuickFilterSimDue}
        onFilterOffline={() => onQuickFilterStatus('offline')}
      />

      {/* Front-Page Analytical Visualizations (Donut + SOC + Activity) */}
      <FleetAnalyticsRow
        batteries={batteries}
        counts={counts}
        lastUpdatedIso={lastUpdatedIso}
        onSelectStatus={onQuickFilterStatus}
      />

      {/* Prominent Fleet GPS Map Section */}
      <FleetGpsMap
        batteries={batteries}
        lowThresholdPct={settings.lowBatteryThresholdPct}
        lastUpdatedIso={lastUpdatedIso}
        onSelectBattery={onSelectBattery}
        heightClass="h-[380px]"
        title="Fleet GPS Overview"
      />

      {/* Clean Fleet Inventory Preview */}
      <InventoryTable
        batteries={batteries}
        customers={customers}
        lowThresholdPct={settings.lowBatteryThresholdPct}
        simWarningDays={settings.simWarningDays}
        filters={filters}
        onFiltersChange={onFiltersChange}
        onClearFilters={onClearFilters}
        onSelectBattery={onSelectBattery}
        onAssignCustomer={onAssignCustomer}
        selectedBatteryId={selectedBatteryId}
        pageSize={8}
        title="Fleet Battery Inventory Preview"
        lastUpdatedIso={lastUpdatedIso}
      />
    </div>
  );
}
