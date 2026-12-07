import { useEffect, useState } from 'react';
import {
  Activity,
  Box,
  FileText,
  Info,
  LayoutGrid,
  MapPin,
  Smartphone,
  UserCog,
  UserPlus,
  X,
} from 'lucide-react';
import { BatteryEvent, BatteryPack } from '../../types/battery';
import {
  formatDateTimeIST,
  formatKm,
  getEffectiveStatus,
  getSimStatus,
} from '../../utils/formatters';
import { SimStatusBadge, StatusBadge } from '../common/StatusBadge';
import { TelemetryCard } from './TelemetryCard';
import { Battery3DViewer } from './Battery3DViewer';
import { ChargeHistoryChart } from './ChargeHistoryChart';
import { OdometerCard } from './OdometerCard';
import { LocationMap } from './LocationMap';
import { SIMManagementCard } from './SIMManagementCard';
import { EventLog } from './EventLog';

type DrawerTab =
  | 'overview'
  | '3d-inspection'
  | 'telemetry'
  | 'location'
  | 'sim'
  | 'events';

interface BatteryDetailDrawerProps {
  battery: BatteryPack | null;
  events: BatteryEvent[];
  lowThresholdPct: number;
  simWarningDays: number;
  onClose: () => void;
  onOpenAssignment: (battery: BatteryPack) => void;
}

export function BatteryDetailDrawer({
  battery,
  events,
  lowThresholdPct,
  simWarningDays,
  onClose,
  onOpenAssignment,
}: BatteryDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<DrawerTab>('overview');

  useEffect(() => {
    if (!battery) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [battery, onClose]);

  if (!battery) return null;

  const status = getEffectiveStatus(battery, lowThresholdPct);
  const simStatus = getSimStatus(battery.sim.daysRemaining, simWarningDays);
  const batteryEvents = events.filter((e) => e.batteryId === battery.id);

  const tabs: Array<{ id: DrawerTab; label: string; icon: typeof LayoutGrid }> = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: '3d-inspection', label: '3D Inspection', icon: Box },
    { id: 'telemetry', label: 'Telemetry', icon: Activity },
    { id: 'location', label: 'Location & Trips', icon: MapPin },
    { id: 'sim', label: 'SIM Management', icon: Smartphone },
    { id: 'events', label: `Event Log (${batteryEvents.length})`, icon: FileText },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#0B1220]/45 backdrop-blur-[1px]"
        onClick={onClose}
      />

      {/* Detail Workspace Drawer */}
      <div className="animate-drawer-in relative z-10 w-full md:w-[820px] lg:w-[940px] xl:w-[1020px] max-w-full h-full bg-[#080B12] shadow-2xl flex flex-col border-l border-white/[0.08]">
        {/* Sticky Header */}
        <div className="bg-[#0B1220] border-b border-white/[0.07] px-6 pt-4 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-[18px] font-semibold font-mono text-white tracking-tight">
                  {battery.id}
                </h2>
                <StatusBadge status={status} size="md" />
                <span className="text-xs text-slate-400">{battery.nickname}</span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                <div>
                  <span className="text-slate-500">Customer: </span>
                  {battery.customerEmail ? (
                    <span className="font-medium text-white">
                      {battery.customerName}{' '}
                      <span className="text-slate-400 font-normal">
                        ({battery.customerEmail})
                      </span>
                    </span>
                  ) : (
                    <span className="text-slate-500">Unassigned</span>
                  )}
                </div>
                <div className="tabular-nums">
                  <span className="text-slate-500">Last seen: </span>
                  <span className="text-slate-200">{formatDateTimeIST(battery.lastSeenIso)}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenAssignment(battery)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-[#356AE6] hover:bg-[#4779EC] text-white text-xs font-medium transition-colors cursor-pointer"
              >
                {battery.customerEmail ? (
                  <>
                    <UserCog className="w-3.5 h-3.5" />
                    <span>Reassign</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Assign customer</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
                aria-label="Close battery details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Linear Underline Tab Bar */}
          <div className="flex items-center gap-5 mt-4 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 pb-2.5 text-[12.5px] font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'border-[#356AE6] text-white'
                      : 'border-transparent text-slate-500 hover:text-slate-200'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${isActive ? 'text-[#60A5FA]' : 'text-slate-500'}`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Workspace Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {activeTab === 'overview' && (
            <>
              <TelemetryCard battery={battery} status={status} />

              {/* Main 3D Inspection Surface directly in Overview */}
              <Battery3DViewer battery={battery} status={status} />

              {/* Compact Summary Row */}
              <div className="nmc-panel rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06]">
                <button
                  type="button"
                  onClick={() => setActiveTab('location')}
                  className="p-4 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
                >
                  <div className="text-[11px] text-slate-500">Lifetime Odometer</div>
                  <div className="text-[15px] font-semibold text-white mt-1 tabular-nums">
                    {formatKm(battery.odometer.lifetimeOdometerKm)}
                  </div>
                  <div className="text-[11.5px] text-slate-400 mt-0.5 truncate">
                    {battery.location.hubName}, {battery.location.city} →
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('telemetry')}
                  className="p-4 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
                >
                  <div className="text-[11px] text-slate-500">Last Charge Session</div>
                  <div className="text-[15px] font-semibold text-[#34D399] mt-1 tabular-nums">
                    +{battery.lastChargeSession.energyAddedKwh.toFixed(2)} kWh
                  </div>
                  <div className="text-[11.5px] text-slate-400 mt-0.5 tabular-nums">
                    {battery.lastChargeSession.startSoc}% → {battery.lastChargeSession.endSoc}% ·
                    View graph →
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('sim')}
                  className="p-4 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
                >
                  <div className="text-[11px] text-slate-500">SIM Status (Admin)</div>
                  <div className="mt-1.5">
                    <SimStatusBadge
                      status={simStatus}
                      daysRemaining={battery.sim.daysRemaining}
                    />
                  </div>
                  <div className="text-[11.5px] text-slate-400 mt-1">
                    {battery.sim.carrier} · Carrier API pending
                  </div>
                </button>
              </div>

              {/* PDF Daly BMS Definitions */}
              <div className="nmc-panel px-4 py-3.5 rounded-xl text-xs text-slate-400 space-y-1.5">
                <div className="flex items-center gap-1.5 font-semibold text-white">
                  <Info className="w-3.5 h-3.5 text-[#60A5FA]" />
                  <span>Daly BMS Telemetry Notes</span>
                </div>
                <p className="leading-relaxed">
                  SOC is calculated via coulomb counting recalibrated at rest (accuracy target
                  pending client confirmation). Terminal Voltage is measured under load/charge by
                  Daly BMS. Positive current indicates charging; negative indicates discharging
                  (sign convention to be confirmed with Daly before production).
                </p>
              </div>
            </>
          )}

          {activeTab === '3d-inspection' && (
            <Battery3DViewer battery={battery} status={status} />
          )}

          {activeTab === 'telemetry' && (
            <>
              <TelemetryCard battery={battery} status={status} />
              <ChargeHistoryChart battery={battery} />
            </>
          )}

          {activeTab === 'location' && (
            <>
              <LocationMap battery={battery} />
              <OdometerCard battery={battery} />
            </>
          )}

          {activeTab === 'sim' && (
            <SIMManagementCard battery={battery} simWarningDays={simWarningDays} />
          )}

          {activeTab === 'events' && (
            <EventLog
              events={batteryEvents}
              lastUpdatedIso={battery.lastUpdatedIso}
              compact
            />
          )}
        </div>
      </div>
    </div>
  );
}
