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
import { STATUS_HEX, STATUS_META } from '../../utils/formatters';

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

const ILLUSTRATIVE_ACTIVITY = [
  { time: '00:00', charging: 48, discharging: 12 },
  { time: '04:00', charging: 62, discharging: 8 },
  { time: '08:00', charging: 29, discharging: 44 },
  { time: '12:00', charging: 24, discharging: 58 },
  { time: '14:30', charging: 34, discharging: 45 },
  { time: '18:00', charging: 28, discharging: 61 },
  { time: '22:00', charging: 51, discharging: 22 },
];

const TOOLTIP_STYLE = {
  backgroundColor: '#101B2D',
  border: 'none',
  borderRadius: '8px',
  padding: '8px 10px',
  fontSize: '12px',
  color: '#F8FAFC',
  boxShadow: '0 8px 24px rgba(16, 27, 45, 0.18)',
};

export function FleetAnalyticsRow({
  batteries,
  counts,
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
      { range: '0–20%', count: 0, fill: '#F59E0B' },
      { range: '21–40%', count: 0, fill: '#94A3B8' },
      { range: '41–60%', count: 0, fill: '#64748B' },
      { range: '61–80%', count: 0, fill: '#356AE6' },
      { range: '81–100%', count: 0, fill: '#101B2D' },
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
    <section className="bg-white border border-[#E6EAF0] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#EFF2F7]">
      {/* 1. Fleet Health Distribution */}
      <div className="lg:col-span-4 p-5 flex flex-col justify-between">
        <div>
          <h3 className="text-[13px] font-semibold text-[#101B2D]">Fleet Health</h3>
          <p className="text-[11.5px] text-[#8492A6] mt-0.5">
            Click a status to filter inventory
          </p>
        </div>

        <div className="grid grid-cols-12 items-center gap-3 mt-3">
          <div className="col-span-6 h-[168px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={70}
                  paddingAngle={2}
                  onClick={(entry) => onSelectStatus(entry.status as BatteryStatus)}
                  className="cursor-pointer outline-none"
                >
                  {donutData.map((d) => (
                    <Cell key={d.status} fill={d.color} stroke="#FFFFFF" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  itemStyle={{ color: '#F8FAFC' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-semibold text-[#101B2D] tabular-nums tracking-tight">
                {batteries.length}
              </span>
              <span className="text-[10px] text-[#8492A6]">packs</span>
            </div>
          </div>

          <div className="col-span-6 space-y-1">
            {donutData.map((d) => (
              <button
                key={d.status}
                type="button"
                onClick={() => onSelectStatus(d.status)}
                className="w-full flex items-center justify-between px-2 py-1 rounded-md hover:bg-[#F4F6FA] text-xs transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 text-[#536278]">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: d.color }}
                  />
                  <span>{d.name}</span>
                </span>
                <span className="font-medium text-[#101B2D] tabular-nums">{d.value}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Battery SOC Distribution */}
      <div className="lg:col-span-4 p-5 flex flex-col justify-between">
        <div className="flex items-baseline justify-between gap-2 mb-3">
          <div>
            <h3 className="text-[13px] font-semibold text-[#101B2D]">SOC Distribution</h3>
            <p className="text-[11.5px] text-[#8492A6] mt-0.5">
              Packs grouped by charge level
            </p>
          </div>
          <span className="text-[10.5px] text-[#8492A6]">Sample</span>
        </div>

        <div className="h-[168px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={socBuckets} margin={{ top: 6, right: 4, left: -24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="2 4" stroke="#EFF2F7" vertical={false} />
              <XAxis
                dataKey="range"
                tick={{ fontSize: 11, fill: '#8492A6' }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#8492A6' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: '#F4F6FA' }}
                contentStyle={TOOLTIP_STYLE}
                itemStyle={{ color: '#F8FAFC' }}
                labelStyle={{ color: '#94A3B8', marginBottom: '2px' }}
              />
              <Bar dataKey="count" name="Packs" radius={[4, 4, 0, 0]} maxBarSize={32}>
                {socBuckets.map((entry) => (
                  <Cell key={entry.range} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. Charging vs Discharging Activity */}
      <div className="lg:col-span-4 p-5 flex flex-col justify-between">
        <div className="flex items-baseline justify-between gap-2 mb-3">
          <div>
            <h3 className="text-[13px] font-semibold text-[#101B2D]">
              Charging vs Discharging
            </h3>
            <p className="text-[11.5px] text-[#8492A6] mt-0.5">
              24-hour active pack profile (IST)
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-[#536278]">
            <span className="inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
              Charge
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6]" />
              Discharge
            </span>
          </div>
        </div>

        <div className="h-[168px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={ILLUSTRATIVE_ACTIVITY}
              margin={{ top: 6, right: 6, left: -24, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="2 4" stroke="#EFF2F7" vertical={false} />
              <XAxis
                dataKey="time"
                tick={{ fontSize: 11, fill: '#8492A6' }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#8492A6' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                itemStyle={{ color: '#F8FAFC' }}
                labelStyle={{ color: '#94A3B8', marginBottom: '2px' }}
                labelFormatter={(l) => `${l} IST`}
              />
              <Area
                type="monotone"
                dataKey="charging"
                name="Charging"
                stroke="#10B981"
                fill="#10B981"
                fillOpacity={0.08}
                strokeWidth={1.8}
              />
              <Area
                type="monotone"
                dataKey="discharging"
                name="Discharging"
                stroke="#3B82F6"
                fill="#3B82F6"
                fillOpacity={0.07}
                strokeWidth={1.8}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
