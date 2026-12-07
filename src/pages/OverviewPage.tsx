import { useMemo, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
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
  STATUS_META,
} from '../utils/formatters';
import { AlertSummary } from '../components/overview/AlertSummary';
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

const STATUS_ORDER: BatteryStatus[] = [
  'charging',
  'discharging',
  'idle',
  'low',
  'fault',
  'offline',
];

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
  const [rightPanelTab, setRightPanelTab] = useState<'health' | '3d'>('health');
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

  const donutData = useMemo(
    () =>
      STATUS_ORDER.map((status) => ({
        status,
        name: STATUS_META[status].label,
        value: counts[status],
        color: STATUS_HEX[status],
      })),
    [counts.charging, counts.discharging, counts.idle, counts.low, counts.fault, counts.offline]
  );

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
      sub: `${reportingPct}% · ${offlineCount} offline`,
      dot: '#3B82F6',
      valueClass: 'text-[#101B2D]',
      onClick: undefined,
    },
    {
      label: 'Charging',
      value: counts.charging,
      sub: 'Active charge current',
      dot: '#10B981',
      valueClass: 'text-[#101B2D]',
      onClick: () => onQuickFilterStatus('charging'),
    },
    {
      label: 'Active Faults',
      value: counts.fault,
      sub: 'BMS / sensor faults',
      dot: '#EF4444',
      valueClass: counts.fault > 0 ? 'text-[#DC2626]' : 'text-[#101B2D]',
      onClick: () => onQuickFilterStatus('fault'),
    },
    {
      label: 'SIM Recharge Due',
      value: simDueCount,
      sub: `Within ${settings.simWarningDays} days`,
      dot: '#F59E0B',
      valueClass: simDueCount > 0 ? 'text-[#B45309]' : 'text-[#101B2D]',
      onClick: onQuickFilterSimDue,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Clean Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-[20px] font-semibold text-[#101B2D] tracking-tight">
            Fleet Overview
          </h1>
          <p className="text-[13px] text-[#536278] mt-0.5">
            60V 16S NMC packs (40Ah &amp; 45Ah · 21700 cells · 200-pack scope) · Illustrative demo data
          </p>
        </div>
        <div className="text-[11.5px] text-[#8492A6] tabular-nums">
          Last updated {formatDateTimeIST(lastUpdatedIso)}
        </div>
      </div>

      {/* Unified Clean 5-Metric Strip */}
      <section className="nmc-panel rounded-xl overflow-hidden grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#EFF2F7]">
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

      {/* Single-Row Operational Alerts */}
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

      {/* Simplified 2-Column Visual Stage: Fleet GPS Map + Tabbed Health / 3D Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-7 flex flex-col">
          <FleetGpsMap
            batteries={batteries}
            lowThresholdPct={settings.lowBatteryThresholdPct}
            lastUpdatedIso={lastUpdatedIso}
            onSelectBattery={onSelectBattery}
            heightClass="h-[370px]"
            title="Fleet GPS Tracking"
          />
        </div>

        <div className="xl:col-span-5 flex flex-col">
          <section className="nmc-panel rounded-xl overflow-hidden flex flex-col flex-1">
            {/* Clean Switcher Header */}
            <div className="px-5 py-3 border-b border-[#EFF2F7] flex items-center justify-between gap-2">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setRightPanelTab('health')}
                  className={`text-[13px] font-semibold pb-0.5 border-b-2 transition-colors cursor-pointer ${
                    rightPanelTab === 'health'
                      ? 'border-[#356AE6] text-[#101B2D]'
                      : 'border-transparent text-[#8492A6] hover:text-[#536278]'
                  }`}
                >
                  Fleet Health
                </button>
                <button
                  type="button"
                  onClick={() => setRightPanelTab('3d')}
                  className={`text-[13px] font-semibold pb-0.5 border-b-2 transition-colors cursor-pointer ${
                    rightPanelTab === '3d'
                      ? 'border-[#356AE6] text-[#101B2D]'
                      : 'border-transparent text-[#8492A6] hover:text-[#536278]'
                  }`}
                >
                  3D Pack Model
                </button>
              </div>

              {rightPanelTab === '3d' && (
                <select
                  aria-label="Select battery pack for 3D preview"
                  value={heroPack.id}
                  onChange={(e) => setHeroPackId(e.target.value)}
                  className="h-7 px-2 rounded-md bg-[#F6F8FB] border border-[#E6EAF0] text-[11.5px] font-mono text-[#101B2D]"
                >
                  {batteries.slice(0, 8).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id} ({p.soc}%)
                    </option>
                  ))}
                </select>
              )}
            </div>

            {rightPanelTab === 'health' ? (
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="grid grid-cols-12 items-center gap-4 my-auto">
                  <div className="col-span-6 h-[210px] relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={donutData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={62}
                          outerRadius={84}
                          paddingAngle={2}
                          onClick={(entry) => onQuickFilterStatus(entry.status as BatteryStatus)}
                          className="cursor-pointer outline-none"
                        >
                          {donutData.map((d) => (
                            <Cell key={d.status} fill={d.color} stroke="#FFFFFF" strokeWidth={2} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#101B2D',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '12px',
                            color: '#FFFFFF',
                          }}
                          itemStyle={{ color: '#FFFFFF' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-semibold text-[#101B2D] tabular-nums">
                        {total}
                      </span>
                      <span className="text-[11px] text-[#8492A6]">Total Packs</span>
                    </div>
                  </div>

                  <div className="col-span-6 space-y-1.5">
                    {donutData.map((d) => (
                      <button
                        key={d.status}
                        type="button"
                        onClick={() => onQuickFilterStatus(d.status)}
                        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md hover:bg-[#F6F8FB] text-[12.5px] transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2 text-[#536278]">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: d.color }}
                          />
                          <span>{d.name}</span>
                        </span>
                        <span className="font-semibold text-[#101B2D] tabular-nums">{d.value}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EFF2F7] flex items-center justify-between text-xs">
                  <span className="text-[#8492A6]">Click any state to filter inventory</span>
                  <button
                    type="button"
                    onClick={() => setRightPanelTab('3d')}
                    className="font-medium text-[#356AE6] hover:underline cursor-pointer"
                  >
                    Open 3D Pack Model →
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col">
                <Battery3DViewer
                  battery={heroPack}
                  status={heroStatus}
                  compactHero
                  onOpenFullDetails={() => onSelectBattery(heroPack.id)}
                />
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Clean Battery Inventory Preview */}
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
        pageSize={6}
        title="Battery Inventory"
        compactHeader
        lastUpdatedIso={lastUpdatedIso}
      />
    </div>
  );
}
