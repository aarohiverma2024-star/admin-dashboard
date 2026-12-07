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
      <div className="fixed inset-0 bg-[#0D1626]/20" onClick={onClose} />
      <div className="animate-popover-in relative z-10 mt-14 mr-3 sm:mr-6 w-[360px] max-w-[calc(100vw-24px)] max-h-[75vh] bg-white border border-[#E6EAF0] rounded-xl shadow-xl flex flex-col overflow-hidden h-fit">
        {/* Header */}
        <div className="px-4 py-3 border-b border-[#E4E9F1] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#356AE6]" />
            <span className="text-sm font-semibold text-[#172338]">Notifications</span>
            <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded-full bg-red-50 text-red-700 tabular-nums">
              {activeAlerts.length} active
            </span>
          </div>
          <div className="flex items-center gap-2">
            {activeAlerts.length > 0 && (
              <button
                type="button"
                onClick={onAcknowledgeAll}
                className="text-xs font-medium text-[#356AE6] hover:underline cursor-pointer"
              >
                Acknowledge all
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-md text-[#8795A8] hover:text-[#172338] hover:bg-slate-100"
              aria-label="Close notifications"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* List */}
        <div className="overflow-y-auto divide-y divide-[#F1F4F9] max-h-[52vh]">
          {alerts.slice(0, 12).map((alert) => {
            const Icon =
              alert.category === 'fault'
                ? AlertOctagon
                : alert.category === 'sim'
                ? Smartphone
                : WifiOff;
            const iconBg =
              alert.severity === 'critical'
                ? 'bg-red-50 text-red-600'
                : 'bg-amber-50 text-amber-600';

            return (
              <div
                key={alert.id}
                className={`px-4 py-3 flex items-start gap-3 transition-colors ${
                  alert.acknowledged ? 'bg-slate-50/70 opacity-70' : 'bg-white hover:bg-[#F8FAFC]'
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
                      className="text-xs font-semibold font-mono text-[#356AE6] hover:underline cursor-pointer"
                    >
                      {alert.batteryId}
                    </button>
                    <span className="text-[11px] text-[#8795A8] tabular-nums">
                      {formatDateTimeIST(alert.timestampIso)}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-[#172338] mt-0.5">{alert.title}</p>
                  <p className="text-[11px] text-[#5B6B82] mt-0.5 leading-snug">
                    {alert.description}
                  </p>
                  {!alert.acknowledged && (
                    <button
                      type="button"
                      onClick={() => onAcknowledgeAlert(alert.id)}
                      className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#5B6B82] hover:text-[#172338] cursor-pointer"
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

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-[#E4E9F1] bg-[#F8FAFC] flex items-center justify-between">
          <span className="text-[11px] text-[#8795A8]">Showing latest fleet alerts</span>
          <button
            type="button"
            onClick={() => {
              onViewAllAlerts();
              onClose();
            }}
            className="text-xs font-medium text-[#356AE6] hover:underline cursor-pointer"
          >
            Open Alerts Console →
          </button>
        </div>
      </div>
    </div>
  );
}
