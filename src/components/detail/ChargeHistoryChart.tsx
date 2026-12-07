import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BatteryPack } from '../../types/battery';
import { formatDateTimeIST, formatTimeIST } from '../../utils/formatters';

interface ChargeHistoryChartProps {
  battery: BatteryPack;
}

export function ChargeHistoryChart({ battery }: ChargeHistoryChartProps) {
  const session = battery.lastChargeSession;

  return (
    <div className="nmc-panel rounded-xl overflow-hidden">
      <div className="px-5 py-3.5 border-b border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="text-[13.5px] font-semibold text-white">
              Last Charge Voltage &amp; Current
            </h4>
            <span className="text-[10.5px] text-slate-500">Illustrative sample</span>
          </div>
          <p className="text-[11.5px] text-slate-400 mt-0.5">
            Terminal Voltage (V) vs Pack Current (A) · Positive = charging, negative = discharging
          </p>
        </div>

        <div className="flex items-center gap-4 text-[11.5px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-0.5 bg-[#60A5FA] rounded" />
            Terminal V
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-0.5 bg-[#10B981] rounded" />
            Current (A)
          </span>
        </div>
      </div>

      <div className="px-4 pt-4 pb-2 h-[250px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={battery.chargeHistory}
            margin={{ top: 6, right: 6, left: -14, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="2 4" stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis
              dataKey="time"
              tick={{ fontSize: 11, fill: '#64748B' }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              yAxisId="voltage"
              orientation="left"
              domain={['dataMin - 1.5', 'dataMax + 1.5']}
              tick={{ fontSize: 11, fill: '#60A5FA' }}
              tickLine={false}
              axisLine={false}
              unit=" V"
            />
            <YAxis
              yAxisId="current"
              orientation="right"
              domain={[-30, 26]}
              tick={{ fontSize: 11, fill: '#34D399' }}
              tickLine={false}
              axisLine={false}
              unit=" A"
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0B1220',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: '8px',
                padding: '8px 10px',
                fontSize: '12px',
                color: '#F8FAFC',
              }}
              itemStyle={{ color: '#F8FAFC' }}
              labelStyle={{ color: '#94A3B8', marginBottom: '2px' }}
              formatter={(value: number, name: string) => {
                if (name === 'Terminal Voltage') return [`${value.toFixed(1)} V`, name];
                const sign = value > 0 ? '+' : '';
                return [`${sign}${value.toFixed(1)} A`, name];
              }}
              labelFormatter={(label) => `${label} IST`}
            />
            <ReferenceLine yAxisId="current" y={0} stroke="rgba(255,255,255,0.16)" strokeDasharray="3 3" />
            <Line
              yAxisId="voltage"
              type="monotone"
              dataKey="terminalVoltage"
              name="Terminal Voltage"
              stroke="#60A5FA"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: '#60A5FA', stroke: '#0B1220', strokeWidth: 2 }}
            />
            <Line
              yAxisId="current"
              type="monotone"
              dataKey="current"
              name="Pack Current"
              stroke="#10B981"
              strokeWidth={1.9}
              dot={false}
              activeDot={{ r: 4, fill: '#10B981', stroke: '#0B1220', strokeWidth: 2 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="border-t border-white/[0.06] bg-white/[0.02] grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06] text-xs">
        <div className="px-4 py-3">
          <div className="text-[10.5px] text-slate-500">Session Window</div>
          <div className="font-semibold text-white mt-0.5 tabular-nums">
            {formatTimeIST(session.startTimeIso).replace(' IST', '')} –{' '}
            {formatTimeIST(session.endTimeIso)}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[10.5px] text-slate-500">SOC Gained</div>
          <div className="font-semibold text-[#34D399] mt-0.5 tabular-nums">
            {session.startSoc}% → {session.endSoc}%
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[10.5px] text-slate-500">Energy Added</div>
          <div className="font-semibold text-white mt-0.5 tabular-nums">
            +{session.energyAddedKwh.toFixed(2)} kWh
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[10.5px] text-slate-500">Peak / Duration</div>
          <div className="font-semibold text-white mt-0.5 tabular-nums">
            +{session.peakCurrentA.toFixed(1)} A · {session.durationMins}m
          </div>
        </div>
      </div>

      <div className="px-5 py-2 border-t border-white/[0.06] flex items-center justify-between text-[10.5px] text-slate-500">
        <span>Daly BMS coulomb-counted session summary</span>
        <span className="tabular-nums">Updated {formatDateTimeIST(battery.lastUpdatedIso)}</span>
      </div>
    </div>
  );
}
