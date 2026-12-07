import { AlertOctagon, Bell, CheckCircle2, Smartphone, WifiOff, X } from 'lucide-react';
import { AlertItem } from '../../types/battery';
import { formatDateTimeIST } from '../../utils/formatters';

interface NotificationPanelProps {
  open: boolean;
  onClose: () => void;
  alerts: AlertItem[];
  onSelectBattery: (batteryId: string) => void;
  onAcknowledgeAlert: (alertId: string) => void;
  onAcknowledgeAll: () => void;
  onViewAllAlerts: () => void;
}

export function NotificationPanel({
  open,
  onClose,
  alerts,
  onSelectBattery,
  onAcknowledgeAlert,
  onAcknowledgeAll,
  onViewAllAlerts,
}: NotificationPanelProps) {
  if (!open) return null;

  const activeAlerts = alerts.filter((a) => !a.acknowledged);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-[#080B12]/50" onClick={onClose} />
      <div className="animate-popover-in relative z-10 mt-14 mr-3 sm:mr-6 w-[360px] max-w-[calc(100vw-24px)] max-h-[75vh] bg-[#0E1420] border border-white/[0.1] rounded-xl shadow-2xl flex flex-col overflow-hidden h-fit">
        <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#60A5FA]" />
            <span className="text-sm font-semibold text-white">Notifications</span>
            <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded bg-red-500/20 text-red-300 tabular-nums">
              {activeAlerts.length} active
            </span>
          </div>
          <div className="flex items-center gap-2">
            {activeAlerts.length > 0 && (
              <button
                type="button"
                onClick={onAcknowledgeAll}
                className="text-xs font-medium text-[#60A5FA] hover:underline cursor-pointer"
              >
                Acknowledge all
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.06]"
              aria-label="Close notifications"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto divide-y divide-white/[0.05] max-h-[52vh]">
          {alerts.slice(0, 12).map((alert) => {
            const Icon =
              alert.category === 'fault'
                ? AlertOctagon
                : alert.category === 'sim'
                ? Smartphone
                : WifiOff;
            const iconBg =
              alert.severity === 'critical'
                ? 'bg-red-500/15 text-red-400'
                : 'bg-amber-500/15 text-amber-400';

            return (
              <div
                key={alert.id}
                className={`px-4 py-3 flex items-start gap-3 transition-colors ${
                  alert.acknowledged ? 'opacity-50' : 'hover:bg-white/[0.03]'
                }`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconBg}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectBattery(alert.batteryId);
                        onClose();
                      }}
                      className="text-xs font-semibold font-mono text-[#60A5FA] hover:underline cursor-pointer"
                    >
                      {alert.batteryId}
                    </button>
                    <span className="text-[10.5px] text-slate-500 tabular-nums">
                      {formatDateTimeIST(alert.timestampIso)}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-white mt-0.5">{alert.title}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                    {alert.description}
                  </p>
                  {!alert.acknowledged && (
                    <button
                      type="button"
                      onClick={() => onAcknowledgeAlert(alert.id)}
                      className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-white cursor-pointer"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      Acknowledge
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-4 py-2.5 border-t border-white/[0.07] bg-white/[0.02] flex items-center justify-between">
          <span className="text-[11px] text-slate-500">Latest fleet alerts</span>
          <button
            type="button"
            onClick={() => {
              onViewAllAlerts();
              onClose();
            }}
            className="text-xs font-medium text-[#60A5FA] hover:underline cursor-pointer"
          >
            Open Alerts Console →
          </button>
        </div>
      </div>
    </div>
  );
}
