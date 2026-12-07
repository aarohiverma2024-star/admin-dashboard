import { useState } from 'react';
import {
  AlertOctagon,
  BatteryLow,
  CheckCheck,
  CheckCircle2,
  Eye,
  Smartphone,
  WifiOff,
} from 'lucide-react';
import { AlertItem } from '../types/battery';
import { formatDateTimeIST } from '../utils/formatters';

interface AlertsPageProps {
  alerts: AlertItem[];
  lastUpdatedIso: string;
  onSelectBattery: (batteryId: string) => void;
  onAcknowledgeAlert: (alertId: string) => void;
  onAcknowledgeAll: () => void;
}

export function AlertsPage({
  alerts,
  lastUpdatedIso,
  onSelectBattery,
  onAcknowledgeAlert,
  onAcknowledgeAll,
}: AlertsPageProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | AlertItem['category']>('all');
  const [showAcknowledged, setShowAcknowledged] = useState(true);

  const filtered = alerts.filter((a) => {
    if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
    if (!showAcknowledged && a.acknowledged) return false;
    return true;
  });

  const activeCount = alerts.filter((a) => !a.acknowledged).length;

  return (
    <div className="space-y-4">
      <section className="bg-white border border-[#E4E9F1] rounded-xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E9F1] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-semibold text-[#172338]">
                Operational Alerts Console
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-700 text-xs font-semibold tabular-nums">
                {activeCount} unacknowledged
              </span>
            </div>
            <p className="text-xs text-[#5B6B82] mt-0.5">
              Last updated: {formatDateTimeIST(lastUpdatedIso)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs text-[#5B6B82] mr-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showAcknowledged}
                onChange={(e) => setShowAcknowledged(e.target.checked)}
                className="rounded border-slate-300 text-[#356AE6]"
              />
              Show acknowledged
            </label>

            {activeCount > 0 && (
              <button
                type="button"
                onClick={onAcknowledgeAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#172338] hover:bg-[#243656] text-white text-xs font-medium cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Acknowledge all
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="px-5 py-3 border-b border-[#E4E9F1] bg-[#FAFBFD] flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: `All (${alerts.length})` },
              {
                id: 'fault',
                label: `BMS Faults (${alerts.filter((a) => a.category === 'fault').length})`,
              },
              {
                id: 'sim',
                label: `SIM Recharge (${alerts.filter((a) => a.category === 'sim').length})`,
              },
              {
                id: 'offline',
                label: `Offline >10m (${alerts.filter((a) => a.category === 'offline').length})`,
              },
              {
                id: 'low_soc',
                label: `Low SOC (${alerts.filter((a) => a.category === 'low_soc').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                categoryFilter === tab.id
                  ? 'bg-[#356AE6] text-white'
                  : 'bg-white border border-[#E4E9F1] text-[#5B6B82] hover:text-[#172338]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Alert Rows */}
        <div className="divide-y divide-[#F1F4F9]">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#8795A8]">
              No alerts match this filter.
            </div>
          ) : (
            filtered.map((alert) => {
              const Icon =
                alert.category === 'fault'
                  ? AlertOctagon
                  : alert.category === 'sim'
                  ? Smartphone
                  : alert.category === 'offline'
                  ? WifiOff
                  : BatteryLow;
              const badgeStyle =
                alert.severity === 'critical'
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200';
              const iconStyle =
                alert.severity === 'critical'
                  ? 'bg-red-100 text-red-600'
                  : alert.category === 'offline'
                  ? 'bg-slate-200 text-slate-600'
                  : 'bg-amber-100 text-amber-700';

              return (
                <div
                  key={alert.id}
                  className={`px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    alert.acknowledged ? 'bg-slate-50/60 opacity-65' : 'bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${iconStyle}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-semibold text-[#172338]">
                          {alert.batteryId}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase border ${badgeStyle}`}
                        >
                          {alert.severity}
                        </span>
                        <span className="text-xs font-semibold text-[#172338]">
                          {alert.title}
                        </span>
                      </div>
                      <p className="text-xs text-[#5B6B82] mt-0.5">{alert.description}</p>
                      <div className="text-[11px] text-[#8795A8] mt-1 tabular-nums">
                        Reported: {formatDateTimeIST(alert.timestampIso)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!alert.acknowledged ? (
                      <button
                        type="button"
                        onClick={() => onAcknowledgeAlert(alert.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E4E9F1] bg-white hover:bg-slate-50 text-xs font-medium text-[#5B6B82] hover:text-[#172338] cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Acknowledge
                      </button>
                    ) : (
                      <span className="text-[11px] font-medium text-emerald-700 px-2">
                        Acknowledged
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => onSelectBattery(alert.batteryId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EFF4FF] hover:bg-[#DCE8FF] text-[#2958C7] text-xs font-medium cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Inspect pack
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
