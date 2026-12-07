import { useEffect, useState } from 'react';
import {
  Activity,
  FileText,
  MapPin,
  UserCog,
  UserPlus,
  X,
} from 'lucide-react';
import { BatteryEvent, BatteryPack } from '../../types/battery';
import { formatDateTimeIST, getEffectiveStatus } from '../../utils/formatters';
import { StatusBadge } from '../common/StatusBadge';
import { TelemetryCard } from './TelemetryCard';
import { ChargeHistoryChart } from './ChargeHistoryChart';
import { OdometerCard } from './OdometerCard';
import { LocationMap } from './LocationMap';
import { SIMManagementCard } from './SIMManagementCard';
import { EventLog } from './EventLog';

type DrawerTab = 'telemetry' | 'location' | 'sim-events';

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
  const [activeTab, setActiveTab] = useState<DrawerTab>('telemetry');

  // Close on Escape key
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
  const batteryEvents = events.filter((e) => e.batteryId === battery.id);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#0D1626]/45 backdrop-blur-[1px]"
        onClick={onClose}
      />

      {/* Drawer panel (full-screen on mobile, 760px wide on desktop) */}
      <div className="relative z-10 w-full md:w-[740px] lg:w-[820px] max-w-full h-full bg-[#F5F7FA] shadow-2xl flex flex-col border-l border-[#E4E9F1]">
        {/* Sticky Identity Header */}
        <div className="bg-white border-b border-[#E4E9F1] px-5 py-4 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-lg font-bold font-mono text-[#172338]">
                  {battery.id}
                </h2>
                <StatusBadge status={status} size="md" />
                <span className="text-xs text-[#8795A8]">· {battery.nickname}</span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5B6B82]">
                <div>
                  <span className="text-[#8795A8]">Customer: </span>
                  {battery.customerEmail ? (
                    <span className="font-medium text-[#172338]">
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
                  <span className="text-[#8795A8]">Last updated: </span>
                  <span className="font-medium text-[#172338]">
                    {formatDateTimeIST(battery.lastUpdatedIso)}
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
                className="p-1.5 rounded-lg text-[#5B6B82] hover:text-[#172338] hover:bg-slate-100 cursor-pointer"
                aria-label="Close battery details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Section Tabs */}
          <div className="flex items-center gap-1 mt-4 border-t border-[#F1F4F9] pt-3">
            {[
              { id: 'telemetry' as const, label: 'Telemetry & Charge Graph', icon: Activity },
              { id: 'location' as const, label: 'Odometer & Location', icon: MapPin },
              {
                id: 'sim-events' as const,
                label: `SIM & Event Log (${batteryEvents.length})`,
                icon: FileText,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#EFF4FF] text-[#2958C7]'
                      : 'text-[#5B6B82] hover:bg-slate-100 hover:text-[#172338]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Always show core Daly BMS Telemetry at top */}
          <TelemetryCard battery={battery} status={status} />

          {activeTab === 'telemetry' && (
            <ChargeHistoryChart battery={battery} />
          )}

          {activeTab === 'location' && (
            <>
              <LocationMap battery={battery} />
              <OdometerCard battery={battery} />
            </>
          )}

          {activeTab === 'sim-events' && (
            <>
              <SIMManagementCard battery={battery} simWarningDays={simWarningDays} />
              <EventLog
                events={batteryEvents}
                lastUpdatedIso={battery.lastUpdatedIso}
                compact
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
