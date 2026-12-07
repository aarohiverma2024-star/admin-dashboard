import { BatteryPack, BatteryStatus } from '../../types/battery';
import {
  formatCurrent,
  formatDateTimeIST,
  formatVoltage,
  STATUS_HEX,
  STATUS_META,
} from '../../utils/formatters';

interface TelemetryCardProps {
  battery: BatteryPack;
  status: BatteryStatus;
}

export function TelemetryCard({ battery, status }: TelemetryCardProps) {
  const isOffline = status === 'offline';

  const currentDirection =
    battery.current > 0
      ? 'Charging (+)'
      : battery.current < 0
      ? 'Discharging (−)'
      : 'No load (0 A)';

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.07em] text-slate-500">
            Daly BMS Telemetry
          </span>
          {isOffline && (
            <span className="px-1.5 py-0.5 rounded bg-slate-700/60 text-slate-300 text-[10px] font-medium">
              Offline · Last-known
            </span>
          )}
        </div>
        <span className="text-[11px] text-slate-500 tabular-nums">
          Updated {formatDateTimeIST(battery.lastUpdatedIso)}
        </span>
      </div>

      <div
        className={`nmc-panel rounded-xl overflow-hidden grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06] ${
          isOffline ? 'opacity-60' : ''
        }`}
      >
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-slate-400">Battery SOC</div>
          <div className="text-[22px] font-semibold text-white mt-1 leading-none tabular-nums">
            {battery.soc}%
          </div>
          <div className="mt-2 h-1 w-full rounded-full bg-white/[0.08] overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${battery.soc}%`,
                backgroundColor: isOffline ? '#64748B' : STATUS_HEX[status],
              }}
            />
          </div>
        </div>

        <div
          className="px-4 py-3.5"
          title="Pack terminal voltage from Daly BMS (differs from resting voltage under load/charge)"
        >
          <div className="text-[11px] font-medium text-slate-400">Terminal Voltage</div>
          <div className="text-[22px] font-semibold text-white mt-1 leading-none tabular-nums">
            {formatVoltage(battery.terminalVoltage)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5 truncate">Daly BMS under load</div>
        </div>

        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-slate-400">Pack Current</div>
          <div
            className={`text-[22px] font-semibold mt-1 leading-none tabular-nums ${
              isOffline
                ? 'text-slate-500'
                : battery.current > 0
                ? 'text-[#34D399]'
                : battery.current < 0
                ? 'text-[#60A5FA]'
                : 'text-white'
            }`}
          >
            {formatCurrent(battery.current)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5 truncate">{currentDirection}</div>
        </div>

        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-slate-400">Pack State</div>
          <div className="flex items-center gap-1.5 mt-1.5">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: STATUS_HEX[status] }}
            />
            <span className="text-[15px] font-semibold text-white truncate">
              {STATUS_META[status].label}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
            Pack temp {battery.packTempC.toFixed(1)} °C
          </div>
        </div>
      </div>

      {battery.faultMessage && (
        <div className="px-3.5 py-2.5 rounded-lg bg-red-500/15 border border-red-500/30 text-xs text-red-200">
          <span className="font-semibold text-red-300">{battery.faultCode}:</span>{' '}
          {battery.faultMessage}
        </div>
      )}
    </div>
  );
}
