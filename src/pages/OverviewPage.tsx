import { useState } from 'react';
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
  STATUS_HEX,
} from '../utils/formatters';
import { AlertSummary } from '../components/overview/AlertSummary';
import { FleetAnalyticsRow } from '../components/overview/FleetAnalyticsRow';
import { Battery3DViewer } from '../components/detail/Battery3DViewer';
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
  const [heroPackId, setHeroPackId] = useState<string>(batteries[0]?.id ?? 'NMC-0248');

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

  const heroPack = batteries.find((b) => b.id === heroPackId) ?? batteries[0];
  const heroStatus = getEffectiveStatus(heroPack, settings.lowBatteryThresholdPct);
  const heroQuickPacks = batteries.slice(0, 6);

  const metrics = [
    {
      label: 'Total Batteries',
      value: total,
      sub: 'Registered NMC packs',
      dot: '#356AE6',
      valueClass: 'text-white',
      onClick: onClearFilters,
    },
    {
      label: 'Online Batteries',
      value: onlineCount,
      sub: `${reportingPct}% reporting · ${offlineCount} offline`,
      dot: '#3B82F6',
      valueClass: 'text-white',
      onClick: undefined,
    },
    {
      label: 'Charging Batteries',
      value: counts.charging,
      sub: 'Positive current active',
      dot: '#10B981',
      valueClass: 'text-[#34D399]',
      onClick: () => onQuickFilterStatus('charging'),
    },
    {
      label: 'Fault Batteries',
      value: counts.fault,
      sub: 'Active BMS / sensor faults',
      dot: '#EF4444',
      valueClass: counts.fault > 0 ? 'text-[#F87171]' : 'text-white',
      onClick: () => onQuickFilterStatus('fault'),
    },
    {
      label: 'SIM Recharge Due',
      value: simDueCount,
      sub: `Expiring within ${settings.simWarningDays} days`,
      dot: '#F59E0B',
      valueClass: simDueCount > 0 ? 'text-[#FBBF24]' : 'text-white',
      onClick: onQuickFilterSimDue,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Compact Editorial Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-[22px] font-semibold text-white tracking-tight leading-tight">
            Fleet Intelligence
          </h1>
          <p className="text-[13px] text-slate-400 mt-0.5">
            Live 3D digital twin, GNSS fleet tracking &amp; Daly BMS telemetry · Illustrative demo data
          </p>
        </div>
        <div className="text-[11.5px] text-slate-500 tabular-nums">
          Last updated {formatDateTimeIST(lastUpdatedIso)}
        </div>
      </div>

      {/* Unified Obsidian Horizontal Metric Strip */}
      <section className="nmc-panel rounded-xl overflow-hidden grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06]">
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
              m.onClick ? 'cursor-pointer hover:bg-white/[0.03]' : ''
            }`}
          >
            <div className="flex items-center gap-2 text-[12px] font-medium text-slate-400">
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: m.dot, boxShadow: `0 0 8px ${m.dot}` }}
              />
              <span className="truncate">{m.label}</span>
            </div>
            <div
              className={`mt-2 text-[30px] font-semibold tracking-tight leading-none tabular-nums ${m.valueClass}`}
            >
              {m.value}
            </div>
            <div className="mt-1.5 text-[11.5px] text-slate-500 truncate tabular-nums">
              {m.sub}
            </div>
          </div>
        ))}
      </section>

      {/* Single-Row Operational Health Bar */}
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

      {/* HERO COMMAND STAGE: Side-by-Side 3D Digital Twin + Live Fleet GPS Map */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left 5 cols: Live Interactive 3D Battery Pack Digital Twin */}
        <div className="xl:col-span-5 flex flex-col gap-2.5">
          {/* Quick Pack Selector Pills for 3D Twin */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {heroQuickPacks.map((p) => {
              const st = getEffectiveStatus(p, settings.lowBatteryThresholdPct);
              const active = p.id === heroPack.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setHeroPackId(p.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#356AE6]/20 border-[#356AE6] text-white'
                      : 'bg-white/[0.03] border-white/[0.07] text-slate-400 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: STATUS_HEX[st] }}
                  />
                  {p.id}
                </button>
              );
            })}
          </div>

          <Battery3DViewer
            battery={heroPack}
            status={heroStatus}
            compactHero
            onOpenFullDetails={() => onSelectBattery(heroPack.id)}
          />
        </div>

        {/* Right 7 cols: First-Class Interactive Fleet GPS Command Map */}
        <div className="xl:col-span-7 flex flex-col">
          <FleetGpsMap
            batteries={batteries}
            lowThresholdPct={settings.lowBatteryThresholdPct}
            lastUpdatedIso={lastUpdatedIso}
            onSelectBattery={onSelectBattery}
            heightClass="h-[378px]"
            title="Live Fleet GPS Command Map"
          />
        </div>
      </div>

      {/* Unified Obsidian Analytical Band */}
      <FleetAnalyticsRow
        batteries={batteries}
        counts={counts}
        lastUpdatedIso={lastUpdatedIso}
        onSelectStatus={onQuickFilterStatus}
      />

      {/* Linear Obsidian Battery Inventory Preview */}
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
