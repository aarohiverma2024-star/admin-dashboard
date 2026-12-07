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
      <section className="nmc-panel rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06]">
        <div className="px-5 py-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-slate-400">
            <Radio className="w-3.5 h-3.5 text-[#10B981]" />
            <span>Active GNSS Reporting (Demo)</span>
          </div>
          <div className="text-[26px] font-semibold text-white mt-1.5 leading-none tabular-nums">
            {liveFixCount}{' '}
            <span className="text-xs font-normal text-slate-500">/ {batteries.length} packs</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
            1-min interval while awake · {formatDateTimeIST(lastUpdatedIso)}
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-slate-400">
            <WifiOff className="w-3.5 h-3.5 text-slate-400" />
            <span>Offline / Last-Known Only</span>
          </div>
          <div className="text-[26px] font-semibold text-slate-300 mt-1.5 leading-none tabular-nums">
            {staleFixCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5">
            No report ≥10 min · Stale positions clearly marked
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-slate-400">
            <MapPin className="w-3.5 h-3.5 text-[#60A5FA]" />
            <span>Operating Hubs</span>
          </div>
          <div className="text-[26px] font-semibold text-white mt-1.5 leading-none tabular-nums">
            {citySummary.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5 truncate">
            {citySummary.map(([c]) => c).join(' · ')}
          </div>
        </div>
      </section>

      <FleetGpsMap
        batteries={batteries}
        lowThresholdPct={lowThresholdPct}
        lastUpdatedIso={lastUpdatedIso}
        onSelectBattery={onSelectBattery}
        heightClass="h-[540px]"
        title="Live Fleet GPS Command Map (Illustrative Coordinates)"
      />

      <section className="nmc-panel rounded-xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[13.5px] font-semibold text-white">Regional Fleet Distribution</h3>
          <span className="text-[11px] text-slate-500 tabular-nums">
            Updated {formatDateTimeIST(lastUpdatedIso)}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {citySummary.map(([city, info]) => (
            <div
              key={city}
              className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06]"
            >
              <div className="text-xs font-medium text-slate-300">{city}</div>
              <div className="text-lg font-semibold text-[#60A5FA] mt-0.5 tabular-nums">
                {info.total}
              </div>
              <div className="text-[11px] text-slate-500 tabular-nums">
                {info.total - info.offline} online · {info.offline} offline
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
