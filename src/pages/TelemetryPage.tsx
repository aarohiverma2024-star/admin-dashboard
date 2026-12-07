import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Battery, Zap } from 'lucide-react';
import { BatteryPack } from '../types/battery';
import {
  formatCurrent,
  formatDateTimeIST,
  formatVoltage,
  getEffectiveStatus,
} from '../utils/formatters';
import { ChargeHistoryChart } from '../components/detail/ChargeHistoryChart';
import { StatusBadge } from '../components/common/StatusBadge';

interface TelemetryPageProps {
  batteries: BatteryPack[];
  lowThresholdPct: number;
  lastUpdatedIso: string;
  onSelectBattery: (batteryId: string) => void;
}

export function TelemetryPage({
  batteries,
  lowThresholdPct,
  lastUpdatedIso,
  onSelectBattery,
}: TelemetryPageProps) {
  const [selectedId, setSelectedId] = useState<string>(batteries[0]?.id ?? 'NMC-0248');

  const onlineBatteries = useMemo(
    () => batteries.filter((b) => b.rawStatus !== 'offline'),
    [batteries]
  );

  const avgSoc = useMemo(() => {
    if (onlineBatteries.length === 0) return 0;
    return Math.round(
      onlineBatteries.reduce((sum, b) => sum + b.soc, 0) / onlineBatteries.length
    );
  }, [onlineBatteries]);

  const avgVoltage = useMemo(() => {
    if (onlineBatteries.length === 0) return 0;
    return (
      onlineBatteries.reduce((sum, b) => sum + b.terminalVoltage, 0) /
      onlineBatteries.length
    );
  }, [onlineBatteries]);

  const netCurrent = useMemo(
    () => onlineBatteries.reduce((sum, b) => sum + b.current, 0),
    [onlineBatteries]
  );

  const socBuckets = useMemo(() => {
    const buckets = [
      { range: '0–20%', count: 0 },
      { range: '21–40%', count: 0 },
      { range: '41–60%', count: 0 },
      { range: '61–80%', count: 0 },
      { range: '81–100%', count: 0 },
    ];
    for (const b of batteries) {
      if (b.soc <= 20) buckets[0].count++;
      else if (b.soc <= 40) buckets[1].count++;
      else if (b.soc <= 60) buckets[2].count++;
      else if (b.soc <= 80) buckets[3].count++;
      else buckets[4].count++;
    }
    return buckets;
  }, [batteries]);

  const inspectedPack =
    batteries.find((b) => b.id === selectedId) ?? batteries[0];

  return (
    <div className="space-y-5">
      {/* Unified Telemetry Metric Strip */}
      <section className="bg-white border border-[#E6EAF0] rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#EFF2F7]">
        <div className="px-5 py-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-[#536278]">
            <Battery className="w-3.5 h-3.5 text-[#356AE6]" />
            <span>Fleet Avg SOC (Online Packs)</span>
          </div>
          <div className="text-[26px] font-semibold text-[#101B2D] mt-1.5 leading-none tabular-nums">
            {avgSoc}%
          </div>
          <div className="text-[11px] text-[#8492A6] mt-1.5 tabular-nums">
            Updated {formatDateTimeIST(lastUpdatedIso)}
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-[#536278]">
            <Zap className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>Avg Terminal Voltage (Daly BMS)</span>
          </div>
          <div className="text-[26px] font-semibold text-[#101B2D] mt-1.5 leading-none tabular-nums">
            {formatVoltage(avgVoltage)}
          </div>
          <div className="text-[11px] text-[#8492A6] mt-1.5 tabular-nums">
            Updated {formatDateTimeIST(lastUpdatedIso)}
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-[#536278]">
            <Activity className="w-3.5 h-3.5 text-[#10B981]" />
            <span>Aggregate Fleet Current</span>
          </div>
          <div className="text-[26px] font-semibold text-[#101B2D] mt-1.5 leading-none tabular-nums">
            {formatCurrent(netCurrent)}
          </div>
          <div className="text-[11px] text-[#8492A6] mt-1.5 tabular-nums">
            Updated {formatDateTimeIST(lastUpdatedIso)}
          </div>
        </div>
      </section>

      {/* SOC Distribution Chart */}
      <div className="bg-white border border-[#E4E9F1] rounded-xl p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-semibold text-[#172338]">
              Fleet SOC Distribution (Illustrative)
            </h3>
            <p className="text-xs text-[#5B6B82]">
              Number of battery packs across state-of-charge bands
            </p>
          </div>
          <span className="text-[11px] text-[#8795A8] tabular-nums">
            Last updated: {formatDateTimeIST(lastUpdatedIso)}
          </span>
        </div>

        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={socBuckets} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" vertical={false} />
              <XAxis
                dataKey="range"
                tick={{ fontSize: 12, fill: '#5B6B82' }}
                tickLine={false}
                axisLine={{ stroke: '#E4E9F1' }}
              />
              <YAxis
                tick={{ fontSize: 12, fill: '#5B6B82' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E4E9F1',
                  borderRadius: '10px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="count" name="Battery Packs" fill="#356AE6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Pack Telemetry Inspector */}
      {inspectedPack && (
        <div className="space-y-3">
          <div className="bg-white border border-[#E4E9F1] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <label className="text-xs font-semibold text-[#172338]">
                Inspect Pack Waveform:
              </label>
              <select
                value={inspectedPack.id}
                onChange={(e) => setSelectedId(e.target.value)}
                className="h-9 px-3 rounded-lg bg-[#F8FAFC] border border-[#E4E9F1] text-xs font-mono text-[#172338]"
              >
                {batteries.slice(0, 25).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.id} — {b.nickname} ({b.soc}%)
                  </option>
                ))}
              </select>
              <StatusBadge status={getEffectiveStatus(inspectedPack, lowThresholdPct)} />
            </div>

            <button
              type="button"
              onClick={() => onSelectBattery(inspectedPack.id)}
              className="text-xs font-medium text-[#356AE6] hover:underline cursor-pointer self-start sm:self-auto"
            >
              Open full battery drawer →
            </button>
          </div>

          <ChargeHistoryChart battery={inspectedPack} />
        </div>
      )}
    </div>
  );
}
