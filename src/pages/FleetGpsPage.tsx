import { useMemo } from 'react';
import { MapPin, Radio, WifiOff } from 'lucide-react';
import { BatteryPack } from '../types/battery';
import { formatDateTimeIST } from '../utils/formatters';
import { FleetGpsMap } from '../components/maps/FleetGpsMap';

interface FleetGpsPageProps {
  batteries: BatteryPack[];
  lowThresholdPct: number;
  lastUpdatedIso: string;
  onSelectBattery: (batteryId: string) => void;
}

export function FleetGpsPage({
  batteries,
  lowThresholdPct,
  lastUpdatedIso,
  onSelectBattery,
}: FleetGpsPageProps) {
  const citySummary = useMemo(() => {
    const map = new Map<string, { total: number; offline: number }>();
    for (const b of batteries) {
      const entry = map.get(b.location.city) ?? { total: 0, offline: 0 };
      entry.total++;
      if (b.rawStatus === 'offline') entry.offline++;
      map.set(b.location.city, entry);
    }
    return Array.from(map.entries()).sort((a, b) => b[1].total - a[1].total);
  }, [batteries]);

  const liveFixCount = batteries.filter((b) => b.location.isLiveFix).length;
  const staleFixCount = batteries.length - liveFixCount;

  return (
    <div className="space-y-5">
      {/* Top GPS Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E4E9F1] rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#5B6B82]">
            <span>Active GNSS Reporting (Demo)</span>
            <Radio className="w-4 h-4 text-[#10B981]" />
          </div>
          <div className="text-2xl font-bold text-[#101B2D] mt-1.5 tabular-nums">
            {liveFixCount}{' '}
            <span className="text-xs font-medium text-[#5B6B82]">/ {batteries.length} packs</span>
          </div>
          <div className="text-[11px] text-[#8795A8] mt-1.5 tabular-nums">
            1-min interval while awake · Last updated {formatDateTimeIST(lastUpdatedIso)}
          </div>
        </div>

        <div className="bg-white border border-[#E4E9F1] rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#5B6B82]">
            <span>Offline / Last-Known Only</span>
            <WifiOff className="w-4 h-4 text-[#64748B]" />
          </div>
          <div className="text-2xl font-bold text-[#64748B] mt-1.5 tabular-nums">
            {staleFixCount}
          </div>
          <div className="text-[11px] text-[#8795A8] mt-1.5">
            No report ≥10 min · Stale positions clearly distinguished
          </div>
        </div>

        <div className="bg-white border border-[#E4E9F1] rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#5B6B82]">
            <span>Active Operating Cities</span>
            <MapPin className="w-4 h-4 text-[#356AE6]" />
          </div>
          <div className="text-2xl font-bold text-[#101B2D] mt-1.5 tabular-nums">
            {citySummary.length}
          </div>
          <div className="text-[11px] text-[#8795A8] mt-1.5 truncate">
            {citySummary.map(([c]) => c).join(', ')}
          </div>
        </div>
      </div>

      {/* Main Full-Height Fleet GPS Map */}
      <FleetGpsMap
        batteries={batteries}
        lowThresholdPct={lowThresholdPct}
        lastUpdatedIso={lastUpdatedIso}
        onSelectBattery={onSelectBattery}
        heightClass="h-[520px]"
        title="Live Fleet GPS Distribution (Illustrative Demo Coordinates)"
      />

      {/* City Hub Breakdown */}
      <section className="bg-white border border-[#E4E9F1] rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-[#101B2D]">Regional Fleet Distribution</h3>
          <span className="text-[11px] text-[#8795A8] tabular-nums">
            Last updated: {formatDateTimeIST(lastUpdatedIso)}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {citySummary.map(([city, info]) => (
            <div
              key={city}
              className="p-3 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]"
            >
              <div className="text-xs font-semibold text-[#101B2D]">{city}</div>
              <div className="text-lg font-bold text-[#356AE6] mt-0.5 tabular-nums">
                {info.total}
              </div>
              <div className="text-[11px] text-[#5B6B82] tabular-nums">
                {info.total - info.offline} online · {info.offline} offline
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
