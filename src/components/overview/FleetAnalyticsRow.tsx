import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BatteryPack, BatteryStatus } from '../../types/battery';
import { formatTimeIST, STATUS_HEX, STATUS_META } from '../../utils/formatters';

interface FleetAnalyticsRowProps {
  batteries: BatteryPack[];
  counts: Record<BatteryStatus, number>;
  lastUpdatedIso: string;
  onSelectStatus: (status: BatteryStatus) => void;
}

const STATUS_ORDER: BatteryStatus[] = [
  'charging',
  'discharging',
  'idle',
  'low',
  'fault',
  'offline',
];

// Illustrative 24h IST fleet charging vs discharging activity
const ILLUSTRATIVE_ACTIVITY = [
  { time: '00:00', charging: 48, discharging: 12 },
  { time: '04:00', charging: 62, discharging: 8 },
  { time: '08:00', charging: 29, discharging: 44 },
  { time: '12:00', charging: 24, discharging: 58 },
  { time: '14:30', charging: 34, discharging: 45 },
  { time: '18:00', charging: 28, discharging: 61 },
  { time: '22:00', charging: 51, discharging: 22 },
];

export function FleetAnalyticsRow({
  batteries,
  counts,
  lastUpdatedIso,
  onSelectStatus,
}: FleetAnalyticsRowProps) {
  const donutData = useMemo(
    () =>
      STATUS_ORDER.map((status) => ({
        status,
        name: STATUS_META[status].label,
        value: counts[status],
        color: STATUS_HEX[status],
      })),
    [counts]
  );

  const socBuckets = useMemo(() => {
    const b = [
      { range: '0-20%', count: 0, fill: '#F59E0B' },
      { range: '21-40%', count: 0, fill: '#3B82F6' },
      { range: '41-60%', count: 0, fill: '#356AE6' },
      { range: '61-80%', count: 0, fill: '#10B981' },
      { range: '81-100%', count: 0, fill: '#059669' },
    ];
    for (const pack of batteries) {
      if (pack.soc <= 20) b[0].count++;
      else if (pack.soc <= 40) b[1].count++;
      else if (pack.soc <= 60) b[2].count++;
      else if (pack.soc <= 80) b[3].count++;
      else b[4].count++;
    }
    return b;
  }, [batteries]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* 1. Fleet Health Interactive Donut */}
      <div className="lg:col-span-4 bg-white border border-[#E4E9F1] rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#101B2D]">Fleet Health Distribution</h3>
            <p className="text-[11.5px] text-[#5B6B82]">Click any state to filter inventory</p>
          </div>
          <span className="text-[10.5px] text-[#8795A8] tabular-nums">
            {formatTimeIST(lastUpdatedIso)}
          </span>
        </div>

        <div className="grid grid-cols-12 items-center gap-2 mt-2">
          <div className="col-span-6 h-[176px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={72}
                  paddingAngle={2}
                  onClick={(entry) => onSelectStatus(entry.status as BatteryStatus)}
                  className="cursor-pointer outline-none"
                >
                  {donutData.map((d) => (
                    <Cell key={d.status} fill={d.color} stroke="#FFFFFF" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E4E9F1',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-bold text-[#101B2D] tabular-nums">
                {batteries.length}
              </span>
              <span className="text-[10px] font-medium text-[#8795A8]">Total Packs</span>
            </div>
          </div>

          <div className="col-span-6 space-y-1.5">
            {donutData.map((d) => (
              <button
                key={d.status}
                type="button"
                onClick={() => onSelectStatus(d.status)}
                className="w-full flex items-center justify-between px-2 py-1 rounded-md hover:bg-[#F4F6FA] text-xs transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-1.5 text-[#5B6B82]">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: d.color }}
                  />
                  <span>{d.name}</span>
                </span>
                <span className="font-semibold text-[#101B2D] tabular-nums">{d.value}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Battery SOC Distribution */}
      <div className="lg:col-span-4 bg-white border border-[#E4E9F1] rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-semibold text-[#101B2D]">Battery SOC Distribution</h3>
              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[9.5px] font-medium text-[#5B6B82]">
                Sample
              </span>
            </div>
            <p className="text-[11.5px] text-[#5B6B82]">Pack count by state-of-charge band</p>
          </div>
          <span className="text-[10.5px] text-[#8795A8] tabular-nums">
            {formatTimeIST(lastUpdatedIso)}
          </span>
        </div>

        <div className="h-[176px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={socBuckets} margin={{ top: 8, right: 6, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" vertical={false} />
              <XAxis
                dataKey="range"
                tick={{ fontSize: 11, fill: '#64748B' }}
                tickLine={false}
                axisLine={{ stroke: '#E4E9F1' }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748B' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E4E9F1',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="count" name="Batteries" radius={[5, 5, 0, 0]}>
                {socBuckets.map((entry) => (
                  <Cell key={entry.range} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. Fleet Charging vs Discharging Activity */}
      <div className="lg:col-span-4 bg-white border border-[#E4E9F1] rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-semibold text-[#101B2D]">
                Charging vs Discharging (IST)
              </h3>
              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[9.5px] font-medium text-[#5B6B82]">
                Sample
              </span>
            </div>
            <p className="text-[11.5px] text-[#5B6B82]">Illustrative 24-hour fleet load profile</p>
          </div>
          <span className="text-[10.5px] text-[#8795A8] tabular-nums">
            {formatTimeIST(lastUpdatedIso)}
          </span>
        </div>

        <div className="h-[176px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={ILLUSTRATIVE_ACTIVITY}
              margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" vertical={false} />
              <XAxis
                dataKey="time"
                tick={{ fontSize: 11, fill: '#64748B' }}
                tickLine={false}
                axisLine={{ stroke: '#E4E9F1' }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748B' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E4E9F1',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                labelFormatter={(l) => `${l} IST`}
              />
              <Area
                type="monotone"
                dataKey="charging"
                name="Charging"
                stroke="#10B981"
                fill="#10B981"
                fillOpacity={0.14}
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="discharging"
                name="Discharging"
                stroke="#3B82F6"
                fill="#3B82F6"
                fillOpacity={0.12}
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
