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
    <div className="bg-white border border-[#E6EAF0] rounded-xl overflow-hidden">
      <div className="px-5 py-3.5 border-b border-[#EFF2F7] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="text-[13.5px] font-semibold text-[#101B2D]">
              Last Charge Voltage &amp; Current
            </h4>
            <span className="text-[10.5px] text-[#8492A6]">Illustrative sample</span>
          </div>
          <p className="text-[11.5px] text-[#8492A6] mt-0.5">
            Terminal Voltage (V) vs Pack Current (A) · Positive = charging, negative = discharging
          </p>
        </div>

        <div className="flex items-center gap-4 text-[11.5px] text-[#536278]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-0.5 bg-[#356AE6] rounded" />
            Terminal V
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-0.5 bg-[#10B981] rounded" />
            Current (A)
          </span>
        </div>
      </div>

      {/* Dual-series chart */}
      <div className="px-4 pt-4 pb-2 h-[250px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={battery.chargeHistory}
            margin={{ top: 6, right: 6, left: -14, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="2 4" stroke="#EFF2F7" vertical={false} />
            <XAxis
              dataKey="time"
              tick={{ fontSize: 11, fill: '#8492A6' }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              yAxisId="voltage"
              orientation="left"
              domain={['dataMin - 1.5', 'dataMax + 1.5']}
              tick={{ fontSize: 11, fill: '#356AE6' }}
              tickLine={false}
              axisLine={false}
              unit=" V"
            />
            <YAxis
              yAxisId="current"
              orientation="right"
              domain={[-30, 26]}
              tick={{ fontSize: 11, fill: '#10B981' }}
              tickLine={false}
              axisLine={false}
              unit=" A"
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#101B2D',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 10px',
                fontSize: '12px',
                color: '#F8FAFC',
                boxShadow: '0 8px 24px rgba(16, 27, 45, 0.2)',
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
            <ReferenceLine yAxisId="current" y={0} stroke="#CBD5E1" strokeDasharray="3 3" />
            <Line
              yAxisId="voltage"
              type="monotone"
              dataKey="terminalVoltage"
              name="Terminal Voltage"
              stroke="#356AE6"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: '#356AE6', stroke: '#FFFFFF', strokeWidth: 2 }}
            />
            <Line
              yAxisId="current"
              type="monotone"
              dataKey="current"
              name="Pack Current"
              stroke="#10B981"
              strokeWidth={1.9}
              dot={false}
              activeDot={{ r: 4, fill: '#10B981', stroke: '#FFFFFF', strokeWidth: 2 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Unified Last Charge Session Strip */}
      <div className="border-t border-[#EFF2F7] bg-[#FAFBFD] grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#EFF2F7] text-xs">
        <div className="px-4 py-3">
          <div className="text-[10.5px] text-[#8492A6]">Session Window</div>
          <div className="font-semibold text-[#101B2D] mt-0.5 tabular-nums">
            {formatTimeIST(session.startTimeIso).replace(' IST', '')} –{' '}
            {formatTimeIST(session.endTimeIso)}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[10.5px] text-[#8492A6]">SOC Gained</div>
          <div className="font-semibold text-[#10B981] mt-0.5 tabular-nums">
            {session.startSoc}% → {session.endSoc}%
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[10.5px] text-[#8492A6]">Energy Added</div>
          <div className="font-semibold text-[#101B2D] mt-0.5 tabular-nums">
            +{session.energyAddedKwh.toFixed(2)} kWh
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[10.5px] text-[#8492A6]">Peak / Duration</div>
          <div className="font-semibold text-[#101B2D] mt-0.5 tabular-nums">
            +{session.peakCurrentA.toFixed(1)} A · {session.durationMins}m
          </div>
        </div>
      </div>

      <div className="px-5 py-2 border-t border-[#EFF2F7] flex items-center justify-between text-[10.5px] text-[#8492A6]">
        <span>Daly BMS coulomb-counted session summary</span>
        <span className="tabular-nums">Updated {formatDateTimeIST(battery.lastUpdatedIso)}</span>
      </div>
    </div>
  );
}
