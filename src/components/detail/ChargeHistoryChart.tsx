import {
  CartesianGrid,
  ComposedChart,
  Legend,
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
    <div className="bg-white border border-[#E4E9F1] rounded-xl p-4 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-semibold text-[#172338]">
              Charge &amp; Telemetry History
            </h4>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[#5B6B82] text-[10px] font-medium">
              Illustrative Sample Data
            </span>
          </div>
          <p className="text-xs text-[#5B6B82] mt-0.5">
            Terminal Voltage (V) vs Pack Current (A) · Positive current = charging, negative = discharging
          </p>
        </div>
        <span className="text-[11px] text-[#8795A8] tabular-nums">
          Last updated: {formatDateTimeIST(battery.lastUpdatedIso)}
        </span>
      </div>

      {/* Dual-series chart */}
      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={battery.chargeHistory}
            margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" vertical={false} />
            <XAxis
              dataKey="time"
              tick={{ fontSize: 11, fill: '#64748B' }}
              tickLine={false}
              axisLine={{ stroke: '#E4E9F1' }}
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
              tick={{ fontSize: 11, fill: '#16A34A' }}
              tickLine={false}
              axisLine={false}
              unit=" A"
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#FFFFFF',
                borderColor: '#E4E9F1',
                borderRadius: '10px',
                fontSize: '12px',
                boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
              }}
              formatter={(value: number, name: string) => {
                if (name === 'Terminal Voltage') return [`${value.toFixed(1)} V`, name];
                const sign = value > 0 ? '+' : '';
                return [`${sign}${value.toFixed(1)} A`, name];
              }}
              labelFormatter={(label) => `Time: ${label} IST`}
            />
            <Legend
              wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              iconType="circle"
            />
            <ReferenceLine yAxisId="current" y={0} stroke="#CBD5E1" strokeDasharray="4 4" />
            <Line
              yAxisId="voltage"
              type="monotone"
              dataKey="terminalVoltage"
              name="Terminal Voltage"
              stroke="#356AE6"
              strokeWidth={2.2}
              dot={false}
              activeDot={{ r: 4, fill: '#356AE6' }}
            />
            <Line
              yAxisId="current"
              type="monotone"
              dataKey="current"
              name="Pack Current"
              stroke="#16A34A"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: '#16A34A' }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Last Charge Session Summary */}
      <div className="pt-3 border-t border-[#F1F4F9]">
        <div className="text-xs font-semibold text-[#172338] mb-2">
          Last Charge Session (Illustrative)
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
            <div className="text-[11px] text-[#8795A8]">Window (IST)</div>
            <div className="font-semibold text-[#172338] mt-0.5 tabular-nums">
              {formatTimeIST(session.startTimeIso).replace(' IST', '')} –{' '}
              {formatTimeIST(session.endTimeIso)}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
            <div className="text-[11px] text-[#8795A8]">SOC Gained</div>
            <div className="font-semibold text-emerald-700 mt-0.5 tabular-nums">
              {session.startSoc}% → {session.endSoc}%
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
            <div className="text-[11px] text-[#8795A8]">Energy Added</div>
            <div className="font-semibold text-[#172338] mt-0.5 tabular-nums">
              +{session.energyAddedKwh.toFixed(2)} kWh
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
            <div className="text-[11px] text-[#8795A8]">Peak Current / Duration</div>
            <div className="font-semibold text-[#172338] mt-0.5 tabular-nums">
              +{session.peakCurrentA.toFixed(1)} A · {session.durationMins}m
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
