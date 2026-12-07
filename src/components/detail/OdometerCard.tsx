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
    <div className="nmc-panel rounded-xl p-4 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Route className="w-4 h-4 text-[#60A5FA]" />
          <h4 className="text-[13px] font-semibold text-white">
            Odometer &amp; Trip Breakdown
          </h4>
        </div>
        <span className="text-[11px] text-slate-500 tabular-nums">
          Updated {formatDateTimeIST(battery.lastUpdatedIso)}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
          <div className="text-[11px] text-slate-400">Last Trip Distance</div>
          <div className="text-lg font-semibold text-white mt-0.5 tabular-nums">
            {formatKm(odo.lastTripDistanceKm)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">GNSS + Estimated</div>
        </div>

        <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
          <div className="text-[11px] text-slate-400">Lifetime Odometer</div>
          <div className="text-lg font-semibold text-white mt-0.5 tabular-nums">
            {formatKm(odo.lifetimeOdometerKm)}
          </div>
          <div className="text-[11px] text-[#60A5FA] mt-0.5">Admin confirmed access</div>
        </div>

        <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06] col-span-2 sm:col-span-1">
          <div className="text-[11px] text-slate-400">Estimated Share</div>
          <div className="text-lg font-semibold text-[#FBBF24] mt-0.5 tabular-nums">
            {odo.estimatedSharePct.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            k = {odo.calibrationKWhPerKm} Wh/km
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-white">Last Trip Composition</span>
          <span className="text-slate-400 tabular-nums">
            GNSS {gnssSharePct}% ({formatKm(odo.gnssDistanceKm)}) · Estimated{' '}
            {odo.estimatedSharePct.toFixed(1)}% ({formatKm(odo.estimatedDistanceKm)})
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden flex">
          <div className="h-full bg-[#356AE6]" style={{ width: `${gnssSharePct}%` }} />
          <div className="h-full bg-[#F59E0B]" style={{ width: `${odo.estimatedSharePct}%` }} />
        </div>
        <div className="flex items-center gap-4 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#356AE6]" />
            GNSS-derived distance (stored separately)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
            Energy-estimated fallback (Wh / k)
          </span>
        </div>
      </div>

      <div className="p-3 rounded-lg bg-white/[0.025] border border-white/[0.06] text-[11.5px] text-slate-400 space-y-1">
        <div className="flex items-center gap-1.5 font-semibold text-white">
          <Info className="w-3.5 h-3.5 text-[#60A5FA]" />
          <span>Odometer Calculation Rules</span>
        </div>
        <p className="leading-relaxed">
          GNSS speed is sampled at 1 Hz and integrated over time with a stationary threshold so no
          distance accumulates while parked. Fix-to-fix GNSS distance is used if speed is
          unavailable. During GNSS loss, distance is estimated from energy consumed (Wh / k), with{' '}
          <span className="font-mono text-white">k</span> calibrated weekly per vehicle (last
          calibrated {formatDateIST(odo.lastCalibrationIso)}).
        </p>
        <div className="flex items-center gap-1 text-[11px] text-slate-500 pt-0.5">
          <Navigation className="w-3 h-3" />
          <span>No confirmed field accuracy target is claimed in this phase.</span>
        </div>
      </div>
    </div>
  );
}
