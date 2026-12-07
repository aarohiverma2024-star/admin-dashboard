import { Info, Navigation, Route } from 'lucide-react';
import { BatteryPack } from '../../types/battery';
import { formatDateIST, formatDateTimeIST, formatKm } from '../../utils/formatters';

interface OdometerCardProps {
  battery: BatteryPack;
}

export function OdometerCard({ battery }: OdometerCardProps) {
  const odo = battery.odometer;
  const gnssSharePct = Number((100 - odo.estimatedSharePct).toFixed(1));

  return (
    <div className="bg-white border border-[#E4E9F1] rounded-xl p-4 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Route className="w-4 h-4 text-[#356AE6]" />
          <h4 className="text-sm font-semibold text-[#172338]">
            Odometer &amp; Trip Breakdown
          </h4>
        </div>
        <span className="text-[11px] text-[#8795A8] tabular-nums">
          Last updated: {formatDateTimeIST(battery.lastUpdatedIso)}
        </span>
      </div>

      {/* Primary Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
          <div className="text-[11px] text-[#5B6B82]">Last Trip Distance</div>
          <div className="text-lg font-bold text-[#172338] mt-0.5 tabular-nums">
            {formatKm(odo.lastTripDistanceKm)}
          </div>
          <div className="text-[11px] text-[#8795A8] mt-0.5">GNSS + Estimated</div>
        </div>

        <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
          <div className="text-[11px] text-[#5B6B82]">Lifetime Odometer</div>
          <div className="text-lg font-bold text-[#172338] mt-0.5 tabular-nums">
            {formatKm(odo.lifetimeOdometerKm)}
          </div>
          <div className="text-[11px] text-[#356AE6] mt-0.5">Admin confirmed access</div>
        </div>

        <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7] col-span-2 sm:col-span-1">
          <div className="text-[11px] text-[#5B6B82]">Estimated Share</div>
          <div className="text-lg font-bold text-amber-700 mt-0.5 tabular-nums">
            {odo.estimatedSharePct.toFixed(1)}%
          </div>
          <div className="text-[11px] text-[#8795A8] mt-0.5">
            k = {odo.calibrationKWhPerKm} Wh/km
          </div>
        </div>
      </div>

      {/* GNSS vs Estimated Split Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[#172338]">Last Trip Composition</span>
          <span className="text-[#5B6B82] tabular-nums">
            GNSS {gnssSharePct}% ({formatKm(odo.gnssDistanceKm)}) · Estimated{' '}
            {odo.estimatedSharePct.toFixed(1)}% ({formatKm(odo.estimatedDistanceKm)})
          </span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
          <div
            className="h-full bg-[#356AE6]"
            style={{ width: `${gnssSharePct}%` }}
            title={`GNSS-derived: ${formatKm(odo.gnssDistanceKm)}`}
          />
          <div
            className="h-full bg-amber-400"
            style={{ width: `${odo.estimatedSharePct}%` }}
            title={`Energy-estimated: ${formatKm(odo.estimatedDistanceKm)}`}
          />
        </div>
        <div className="flex items-center gap-4 text-[11px] text-[#5B6B82]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#356AE6]" />
            GNSS-derived distance (stored separately)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            Energy-estimated fallback (Wh / k)
          </span>
        </div>
      </div>

      {/* Calculation Methodology Note */}
      <div className="p-3 rounded-lg bg-[#F5F7FA] border border-[#E4E9F1] text-[11.5px] text-[#5B6B82] space-y-1">
        <div className="flex items-center gap-1.5 font-semibold text-[#172338]">
          <Info className="w-3.5 h-3.5 text-[#356AE6]" />
          <span>Odometer Calculation Rules</span>
        </div>
        <p className="leading-relaxed">
          GNSS speed is sampled at 1 Hz and integrated over time with a stationary threshold so no
          distance accumulates while parked. Fix-to-fix GNSS distance is used if speed is
          unavailable. During GNSS loss, distance is estimated from energy consumed (Wh / k), with{' '}
          <span className="font-mono text-[#172338]">k</span> calibrated weekly per vehicle (last
          calibrated {formatDateIST(odo.lastCalibrationIso)}).
        </p>
        <div className="flex items-center gap-1 text-[11px] text-[#8795A8] pt-0.5">
          <Navigation className="w-3 h-3" />
          <span>No confirmed field accuracy target is claimed in this phase.</span>
        </div>
      </div>
    </div>
  );
}
