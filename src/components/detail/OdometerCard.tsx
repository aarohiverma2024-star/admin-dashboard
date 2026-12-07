import { Info, Navigation, Route } from 'lucide-react';
import { BatteryPack } from '../../types/battery';
import { formatDateIST, formatDateTimeIST, formatKm } from '../../utils/formatters';

interface OdometerCardProps {
  battery: BatteryPack;
}

export function OdometerCard({ battery }: OdometerCardProps) {
  const odo = battery.odometer;
  const lastTripGnssPct = Number((100 - odo.estimatedSharePct).toFixed(1));
  const lifetimeGnssPct = Number((100 - odo.lifetimeEstimatedSharePct).toFixed(1));

  return (
    <div className="bg-white border border-[#E6EAF0] rounded-xl p-4 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Route className="w-4 h-4 text-[#356AE6]" />
          <h4 className="text-[13.5px] font-semibold text-[#101B2D]">
            Odometer &amp; Trip Breakdown
          </h4>
        </div>
        <span className="text-[11px] text-[#8492A6] tabular-nums">
          Last updated {formatDateTimeIST(battery.lastUpdatedIso)}
        </span>
      </div>

      {/* Primary Totals */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Last Trip with GPS vs Estimated Split */}
        <div className="p-3.5 rounded-lg bg-[#F6F8FB] border border-[#EFF2F7] space-y-2">
          <div className="flex items-baseline justify-between">
            <span className="text-[11.5px] font-medium text-[#536278]">Last Trip Distance</span>
            <span className="text-lg font-bold text-[#101B2D] tabular-nums">
              {formatKm(odo.lastTripDistanceKm)}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200/80 overflow-hidden flex">
            <div className="h-full bg-[#356AE6]" style={{ width: `${lastTripGnssPct}%` }} />
            <div className="h-full bg-[#F59E0B]" style={{ width: `${odo.estimatedSharePct}%` }} />
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#536278] tabular-nums">
            <span>
              GPS: <strong className="text-[#101B2D]">{formatKm(odo.gnssDistanceKm)}</strong> (
              {lastTripGnssPct}%)
            </span>
            <span>
              Est: <strong className="text-[#B45309]">{formatKm(odo.estimatedDistanceKm)}</strong> (
              {odo.estimatedSharePct.toFixed(1)}%)
            </span>
          </div>
        </div>

        {/* Lifetime Odometer with GPS vs Estimated Split (Official Spec Section 6 #4) */}
        <div className="p-3.5 rounded-lg bg-[#F6F8FB] border border-[#EFF2F7] space-y-2">
          <div className="flex items-baseline justify-between">
            <span className="text-[11.5px] font-medium text-[#536278]">Lifetime Odometer</span>
            <span className="text-lg font-bold text-[#101B2D] tabular-nums">
              {formatKm(odo.lifetimeOdometerKm)}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200/80 overflow-hidden flex">
            <div className="h-full bg-[#356AE6]" style={{ width: `${lifetimeGnssPct}%` }} />
            <div
              className="h-full bg-[#F59E0B]"
              style={{ width: `${odo.lifetimeEstimatedSharePct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#536278] tabular-nums">
            <span>
              GPS: <strong className="text-[#101B2D]">{formatKm(odo.lifetimeGnssKm)}</strong> (
              {lifetimeGnssPct}%)
            </span>
            <span>
              Est:{' '}
              <strong className="text-[#B45309]">{formatKm(odo.lifetimeEstimatedKm)}</strong> (
              {odo.lifetimeEstimatedSharePct.toFixed(1)}%)
            </span>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#536278]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#356AE6]" />
            GNSS-derived (1 Hz speed / fix-to-fix fallback)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
            Energy-estimated (Wh / k)
          </span>
        </div>
        <span className="font-mono text-[11px] text-[#101B2D]">
          k = {odo.calibrationKWhPerKm} Wh/km (cal. {formatDateIST(odo.lastCalibrationIso)})
        </span>
      </div>

      {/* Calculation Rules */}
      <div className="p-3 rounded-lg bg-[#FAFBFD] border border-[#EFF2F7] text-[11.5px] text-[#536278] space-y-1">
        <div className="flex items-center gap-1.5 font-semibold text-[#101B2D]">
          <Info className="w-3.5 h-3.5 text-[#356AE6]" />
          <span>Odometer Calculation Rules</span>
        </div>
        <p className="leading-relaxed">
          GNSS speed with fix quality is sampled at 1 Hz and integrated over time with a stationary
          threshold so parked packs accumulate zero distance. Fix-to-fix GNSS distance is used if
          speed is unavailable. During GNSS loss, distance is estimated as Wh used / k, with k
          recalibrated weekly per vehicle. GNSS and estimated distances are stored separately.
        </p>
        <div className="flex items-center gap-1 text-[11px] text-[#8492A6] pt-0.5">
          <Navigation className="w-3 h-3" />
          <span>Battery % accuracy target remains pending client confirmation.</span>
        </div>
      </div>
    </div>
  );
}
