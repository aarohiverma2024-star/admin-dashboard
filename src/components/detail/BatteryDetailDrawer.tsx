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
        className="fixed inset-0 bg-[#0B1324]/50 backdrop-blur-[1px]"
        onClick={onClose}
      />

      {/* Detail Workspace Drawer */}
      <div className="relative z-10 w-full md:w-[820px] lg:w-[940px] xl:w-[1000px] max-w-full h-full bg-[#F4F6FA] shadow-2xl flex flex-col border-l border-[#E4E9F1]">
        {/* Sticky Identity Header */}
        <div className="bg-white border-b border-[#E4E9F1] px-5 pt-4 pb-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-lg font-bold font-mono text-[#101B2D]">
                  {battery.id}
                </h2>
                <StatusBadge status={status} size="md" />
                <span className="text-xs font-medium text-[#5B6B82]">
                  {battery.nickname}
                </span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5B6B82]">
                <div>
                  <span className="text-[#8795A8]">Customer: </span>
                  {battery.customerEmail ? (
                    <span className="font-medium text-[#101B2D]">
                      {battery.customerName}{' '}
                      <span className="text-[#5B6B82] font-normal">
                        ({battery.customerEmail})
                      </span>
                    </span>
                  ) : (
                    <span className="italic text-[#8795A8]">Unassigned</span>
                  )}
                </div>
                <div className="tabular-nums">
                  <span className="text-[#8795A8]">Last seen: </span>
                  <span className="font-medium text-[#101B2D]">
                    {formatDateTimeIST(battery.lastSeenIso)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenAssignment(battery)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#356AE6] hover:bg-[#2958C7] text-white text-xs font-medium transition-colors cursor-pointer"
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
                className="p-1.5 rounded-lg text-[#5B6B82] hover:text-[#101B2D] hover:bg-slate-100 cursor-pointer"
                aria-label="Close battery details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* 6-Tab Workspace Navigation */}
          <div className="flex items-center gap-1 mt-3.5 pt-3 border-t border-[#F1F4F9] overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#EFF4FF] text-[#2958C7] font-semibold'
                      : 'text-[#5B6B82] hover:bg-slate-100 hover:text-[#101B2D]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Workspace Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {activeTab === 'overview' && (
            <>
              <TelemetryCard battery={battery} status={status} />

              {/* PDF Engineering Definitions & Pending Confirmations */}
              <div className="bg-white border border-[#E4E9F1] rounded-xl p-4 space-y-2.5 text-xs text-[#5B6B82]">
                <div className="flex items-center gap-1.5 font-semibold text-[#101B2D]">
                  <Info className="w-4 h-4 text-[#356AE6]" />
                  <span>Daly BMS Measurement Definitions</span>
                </div>
                <ul className="space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li>
                    <strong className="text-[#101B2D]">Battery SOC (%):</strong> Calculated via
                    coulomb counting from the Daly BMS, recalibrated at rest. Target accuracy
                    remains a <em>pending client decision</em>.
                  </li>
                  <li>
                    <strong className="text-[#101B2D]">Terminal Voltage (V):</strong> Pack terminal
                    voltage measured under load/charge by Daly BMS (distinct from resting voltage).
                  </li>
                  <li>
                    <strong className="text-[#101B2D]">Current (A):</strong> Positive (+) indicates
                    charging; negative (−) indicates discharging. Sign convention to be confirmed
                    with Daly prior to production hardware integration.
                  </li>
                </ul>
              </div>

              {/* Quick Jump Summary Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('3d-inspection')}
                  className="p-4 rounded-xl bg-white border border-[#E4E9F1] hover:border-[#356AE6]/50 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-[#356AE6]">
                    <span>3D Pack Inspection</span>
                    <Box className="w-4 h-4" />
                  </div>
                  <div className="text-sm font-semibold text-[#101B2D] mt-1.5">
                    360° Interactive Model
                  </div>
                  <p className="text-[11px] text-[#5B6B82] mt-0.5">
                    Orbit, explode components &amp; inspect technical x-ray →
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('location')}
                  className="p-4 rounded-xl bg-white border border-[#E4E9F1] hover:border-[#356AE6]/50 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-[#5B6B82]">
                    <span>Location &amp; Odometer</span>
                    <MapPin className="w-4 h-4 text-[#356AE6]" />
                  </div>
                  <div className="text-sm font-semibold text-[#101B2D] mt-1.5 tabular-nums">
                    {formatKm(battery.odometer.lifetimeOdometerKm)}
                  </div>
                  <p className="text-[11px] text-[#5B6B82] mt-0.5 truncate">
                    {battery.location.hubName}, {battery.location.city}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('sim')}
                  className="p-4 rounded-xl bg-white border border-[#E4E9F1] hover:border-[#356AE6]/50 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-[#5B6B82]">
                    <span>SIM Status (Admin)</span>
                    <Smartphone className="w-4 h-4 text-[#356AE6]" />
                  </div>
                  <div className="mt-1.5">
                    <SimStatusBadge
                      status={simStatus}
                      daysRemaining={battery.sim.daysRemaining}
                    />
                  </div>
                  <p className="text-[11px] text-[#5B6B82] mt-1">
                    {battery.sim.carrier} · Carrier API pending
                  </p>
                </button>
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
