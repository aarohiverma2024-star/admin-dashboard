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
    <section className="nmc-panel rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-white/[0.06] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-semibold text-white">Operational Alerts Console</h2>
            <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 text-xs font-semibold tabular-nums">
              {activeCount} unacknowledged
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            Updated {formatDateTimeIST(lastUpdatedIso)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-400 mr-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showAcknowledged}
              onChange={(e) => setShowAcknowledged(e.target.checked)}
              className="rounded border-slate-600 bg-transparent text-[#356AE6]"
            />
            Show acknowledged
          </label>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={onAcknowledgeAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#356AE6] hover:bg-[#4779EC] text-white text-xs font-medium cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Acknowledge all
            </button>
          )}
        </div>
      </div>

      <div className="px-5 py-2.5 border-b border-white/[0.06] flex flex-wrap gap-1.5">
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
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              categoryFilter === tab.id
                ? 'bg-[#356AE6] text-white'
                : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="divide-y divide-white/[0.05]">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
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
                ? 'bg-red-500/15 text-red-300 border-red-500/25'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/25';
            const iconStyle =
              alert.severity === 'critical'
                ? 'bg-red-500/15 text-red-400'
                : alert.category === 'offline'
                ? 'bg-slate-600/25 text-slate-400'
                : 'bg-amber-500/15 text-amber-400';

            return (
              <div
                key={alert.id}
                className={`px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  alert.acknowledged ? 'opacity-50' : 'hover:bg-white/[0.025]'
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
                      <span className="font-mono text-xs font-semibold text-white">
                        {alert.batteryId}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase border ${badgeStyle}`}
                      >
                        {alert.severity}
                      </span>
                      <span className="text-xs font-semibold text-white">{alert.title}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{alert.description}</p>
                    <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                      Reported {formatDateTimeIST(alert.timestampIso)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!alert.acknowledged ? (
                    <button
                      type="button"
                      onClick={() => onAcknowledgeAlert(alert.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Acknowledge
                    </button>
                  ) : (
                    <span className="text-[11px] font-medium text-emerald-400 px-2">
                      Acknowledged
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => onSelectBattery(alert.batteryId)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#356AE6]/20 hover:bg-[#356AE6] text-[#93C5FD] hover:text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Inspect
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
