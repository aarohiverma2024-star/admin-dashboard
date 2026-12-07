import {
  AdminSettings,
  BatteryPack,
  BatteryStatus,
  CustomerAccount,
} from '../types/battery';
import {
  formatDateTimeIST,
  getEffectiveStatus,
  getSimStatus,
} from '../utils/formatters';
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

  const metrics = [
    {
      label: 'Total Batteries',
      value: total,
      sub: 'Registered NMC packs',
      dot: '#356AE6',
      valueClass: 'text-[#101B2D]',
      onClick: onClearFilters,
    },
    {
      label: 'Online Batteries',
      value: onlineCount,
      sub: `${reportingPct}% reporting · ${offlineCount} offline`,
      dot: '#3B82F6',
      valueClass: 'text-[#101B2D]',
      onClick: undefined,
    },
    {
      label: 'Charging Batteries',
      value: counts.charging,
      sub: 'Positive current active',
      dot: '#10B981',
      valueClass: 'text-[#101B2D]',
      onClick: () => onQuickFilterStatus('charging'),
    },
    {
      label: 'Fault Batteries',
      value: counts.fault,
      sub: 'Active BMS / sensor faults',
      dot: '#EF4444',
      valueClass: counts.fault > 0 ? 'text-[#DC2626]' : 'text-[#101B2D]',
      onClick: () => onQuickFilterStatus('fault'),
    },
    {
      label: 'SIM Recharge Due',
      value: simDueCount,
      sub: `Expiring within ${settings.simWarningDays} days`,
      dot: '#F59E0B',
      valueClass: simDueCount > 0 ? 'text-[#B45309]' : 'text-[#101B2D]',
      onClick: onQuickFilterSimDue,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Compact Editorial Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-[20px] font-semibold text-[#101B2D] tracking-tight leading-tight">
            Fleet Overview
          </h1>
          <p className="text-[13px] text-[#536278] mt-0.5">
            Operational health, telemetry and GPS coverage · Illustrative demo data
          </p>
        </div>
        <div className="text-[11.5px] text-[#8492A6] tabular-nums">
          Last updated {formatDateTimeIST(lastUpdatedIso)}
        </div>
      </div>

      {/* Unified Horizontal Metric Strip (Linear / Stripe style — no 5 repetitive boxes) */}
      <section className="bg-white border border-[#E6EAF0] rounded-xl overflow-hidden grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#EFF2F7]">
        {metrics.map((m) => (
          <div
            key={m.label}
            role={m.onClick ? 'button' : undefined}
            tabIndex={m.onClick ? 0 : undefined}
            onClick={m.onClick}
            onKeyDown={(e) => {
              if (m.onClick && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                m.onClick();
              }
            }}
            className={`px-5 py-4 transition-colors ${
              m.onClick ? 'cursor-pointer hover:bg-[#FAFBFD]' : ''
            }`}
          >
            <div className="flex items-center gap-2 text-[12px] font-medium text-[#536278]">
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: m.dot }}
              />
              <span className="truncate">{m.label}</span>
            </div>
            <div
              className={`mt-2 text-[28px] font-semibold tracking-tight leading-none tabular-nums ${m.valueClass}`}
            >
              {m.value}
            </div>
            <div className="mt-1.5 text-[11.5px] text-[#8492A6] truncate tabular-nums">
              {m.sub}
            </div>
          </div>
        ))}
      </section>

      {/* Compact Single-Row Operational Health Strip */}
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

      {/* Unified Analytical Band (Fleet Health + SOC + Activity) */}
      <FleetAnalyticsRow
        batteries={batteries}
        counts={counts}
        lastUpdatedIso={lastUpdatedIso}
        onSelectStatus={onQuickFilterStatus}
      />

      {/* First-Class Fleet GPS Map */}
      <FleetGpsMap
        batteries={batteries}
        lowThresholdPct={settings.lowBatteryThresholdPct}
        lastUpdatedIso={lastUpdatedIso}
        onSelectBattery={onSelectBattery}
        heightClass="h-[390px]"
        title="Fleet GPS Tracking"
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
        title="Battery Inventory Preview"
        compactHeader
        lastUpdatedIso={lastUpdatedIso}
      />
    </div>
  );
}
