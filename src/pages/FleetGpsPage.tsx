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
      {/* Unified GPS Metric Strip */}
      <section className="bg-white border border-[#E6EAF0] rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#EFF2F7]">
        <div className="px-5 py-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-[#536278]">
            <Radio className="w-3.5 h-3.5 text-[#10B981]" />
            <span>Active GNSS Reporting (Demo)</span>
          </div>
          <div className="text-[26px] font-semibold text-[#101B2D] mt-1.5 leading-none tabular-nums">
            {liveFixCount}{' '}
            <span className="text-xs font-normal text-[#8492A6]">/ {batteries.length} packs</span>
          </div>
          <div className="text-[11px] text-[#8492A6] mt-1.5 tabular-nums">
            1-min interval while awake · {formatDateTimeIST(lastUpdatedIso)}
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-[#536278]">
            <WifiOff className="w-3.5 h-3.5 text-[#64748B]" />
            <span>Offline / Last-Known Only</span>
          </div>
          <div className="text-[26px] font-semibold text-[#64748B] mt-1.5 leading-none tabular-nums">
            {staleFixCount}
          </div>
          <div className="text-[11px] text-[#8492A6] mt-1.5">
            No report ≥10 min · Stale positions clearly marked
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-[#536278]">
            <MapPin className="w-3.5 h-3.5 text-[#356AE6]" />
            <span>Operating Hubs</span>
          </div>
          <div className="text-[26px] font-semibold text-[#101B2D] mt-1.5 leading-none tabular-nums">
            {citySummary.length}
          </div>
          <div className="text-[11px] text-[#8492A6] mt-1.5 truncate">
            {citySummary.map(([c]) => c).join(' · ')}
          </div>
        </div>
      </section>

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
