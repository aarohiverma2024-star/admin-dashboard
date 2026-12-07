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
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8492A6]">
            Daly BMS Telemetry
          </span>
          {isOffline && (
            <span className="px-1.5 py-0.5 rounded bg-slate-200/80 text-[#536278] text-[10px] font-medium">
              Offline · Last-known
            </span>
          )}
        </div>
        <span className="text-[11px] text-[#8492A6] tabular-nums">
          Updated {formatDateTimeIST(battery.lastUpdatedIso)}
        </span>
      </div>

      {/* Unified 4-metric strip (Linear / Stripe style) */}
      <div
        className={`bg-white border border-[#E6EAF0] rounded-xl overflow-hidden grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#EFF2F7] ${
          isOffline ? 'opacity-65' : ''
        }`}
      >
        {/* SOC */}
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-[#8492A6]">Battery SOC</div>
          <div className="text-[22px] font-semibold text-[#101B2D] mt-1 leading-none tabular-nums">
            {battery.soc}%
          </div>
          <div className="mt-2 h-1 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${battery.soc}%`,
                backgroundColor: isOffline ? '#94A3B8' : STATUS_HEX[status],
              }}
            />
          </div>
        </div>

        {/* Terminal Voltage */}
        <div
          className="px-4 py-3.5"
          title="Pack terminal voltage from Daly BMS (differs from resting voltage under load/charge)"
        >
          <div className="text-[11px] font-medium text-[#8492A6]">Terminal Voltage</div>
          <div className="text-[22px] font-semibold text-[#101B2D] mt-1 leading-none tabular-nums">
            {formatVoltage(battery.terminalVoltage)}
          </div>
          <div className="text-[11px] text-[#8492A6] mt-1.5 truncate">Daly BMS under load</div>
        </div>

        {/* Pack Current */}
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-[#8492A6]">Pack Current</div>
          <div
            className={`text-[22px] font-semibold mt-1 leading-none tabular-nums ${
              isOffline
                ? 'text-[#64748B]'
                : battery.current > 0
                ? 'text-[#10B981]'
                : battery.current < 0
                ? 'text-[#3B82F6]'
                : 'text-[#101B2D]'
            }`}
          >
            {formatCurrent(battery.current)}
          </div>
          <div className="text-[11px] text-[#8492A6] mt-1.5 truncate">{currentDirection}</div>
        </div>

        {/* State & Temp */}
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-[#8492A6]">Pack State</div>
          <div className="flex items-center gap-1.5 mt-1.5">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: STATUS_HEX[status] }}
            />
            <span className="text-[15px] font-semibold text-[#101B2D] truncate">
              {STATUS_META[status].label}
            </span>
          </div>
          <div className="text-[11px] text-[#8492A6] mt-1.5 tabular-nums">
            Pack temp {battery.packTempC.toFixed(1)} °C
          </div>
        </div>
      </div>

      {battery.faultMessage && (
        <div className="px-3.5 py-2.5 rounded-lg bg-red-50/80 border border-red-200/80 text-xs text-red-800">
          <span className="font-semibold">{battery.faultCode}:</span> {battery.faultMessage}
        </div>
      )}
    </div>
  );
}
