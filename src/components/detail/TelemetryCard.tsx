import { Activity, Battery, Gauge, Zap } from 'lucide-react';
import { BatteryPack, BatteryStatus } from '../../types/battery';
import {
  formatCurrent,
  formatDateTimeIST,
  formatVoltage,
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
      ? 'Discharging (-)'
      : 'No load (0 A)';

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5B6B82]">
            Daly BMS Telemetry
          </h3>
          {isOffline && (
            <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-600 text-[10px] font-semibold">
              Offline · Last-known values
            </span>
          )}
        </div>
        <span className="text-[11px] text-[#8795A8] tabular-nums">
          Last updated: {formatDateTimeIST(battery.lastUpdatedIso)}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {/* SOC */}
        <div
          className={`p-3 rounded-xl border border-[#E4E9F1] bg-white ${
            isOffline ? 'opacity-65' : ''
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-[#5B6B82]">
            <span>Battery SOC</span>
            <Battery className="w-3.5 h-3.5 text-[#356AE6]" />
          </div>
          <div className="text-xl font-bold text-[#172338] mt-1 tabular-nums">
            {battery.soc}%
          </div>
          <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full ${
                isOffline
                  ? 'bg-slate-400'
                  : status === 'low'
                  ? 'bg-amber-500'
                  : status === 'fault'
                  ? 'bg-red-500'
                  : status === 'charging'
                  ? 'bg-emerald-500'
                  : 'bg-[#356AE6]'
              }`}
              style={{ width: `${battery.soc}%` }}
            />
          </div>
        </div>

        {/* Terminal Voltage */}
        <div
          className={`p-3 rounded-xl border border-[#E4E9F1] bg-white ${
            isOffline ? 'opacity-65' : ''
          }`}
          title="Pack terminal voltage from Daly BMS (differs from resting voltage under load/charge)"
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-[#5B6B82]">
            <span>Terminal Voltage</span>
            <Zap className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-[#172338] mt-1 tabular-nums">
            {formatVoltage(battery.terminalVoltage)}
          </div>
          <div className="text-[11px] text-[#8795A8] mt-1 truncate">
            Daly BMS under load
          </div>
        </div>

        {/* Current */}
        <div
          className={`p-3 rounded-xl border border-[#E4E9F1] bg-white ${
            isOffline ? 'opacity-65' : ''
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-[#5B6B82]">
            <span>Pack Current</span>
            <Activity className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div
            className={`text-xl font-bold mt-1 tabular-nums ${
              isOffline
                ? 'text-slate-500'
                : battery.current > 0
                ? 'text-emerald-600'
                : battery.current < 0
                ? 'text-[#356AE6]'
                : 'text-[#172338]'
            }`}
          >
            {formatCurrent(battery.current)}
          </div>
          <div className="text-[11px] text-[#8795A8] mt-1 truncate">
            {currentDirection}
          </div>
        </div>

        {/* Charging/Discharging State */}
        <div
          className={`p-3 rounded-xl border border-[#E4E9F1] bg-white ${
            isOffline ? 'opacity-65' : ''
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-[#5B6B82]">
            <span>Pack State</span>
            <Gauge className="w-3.5 h-3.5 text-[#5B6B82]" />
          </div>
          <div className="text-base font-bold text-[#172338] mt-1.5 truncate">
            {STATUS_META[status].label}
          </div>
          <div className="text-[11px] text-[#8795A8] mt-1 tabular-nums">
            Temp {battery.packTempC.toFixed(1)} °C
          </div>
        </div>
      </div>

      {/* Daly BMS note & Fault banner if applicable */}
      {battery.faultMessage && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
          <span className="font-semibold">{battery.faultCode}:</span> {battery.faultMessage}
        </div>
      )}
    </div>
  );
}
