import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Crosshair,
  Eye,
  Maximize2,
  Minimize2,
  Radio,
  Search,
  X,
} from 'lucide-react';
import { BatteryPack, BatteryStatus } from '../../types/battery';
import {
  formatCurrent,
  formatDateTimeIST,
  formatVoltage,
  getEffectiveStatus,
  STATUS_HEX,
  STATUS_META,
} from '../../utils/formatters';
import { StatusBadge } from '../common/StatusBadge';

interface FleetGpsMapProps {
  batteries: BatteryPack[];
  lowThresholdPct: number;
  lastUpdatedIso: string;
  onSelectBattery: (batteryId: string) => void;
  heightClass?: string;
  title?: string;
}

const STATUS_LIST: Array<BatteryStatus | 'all'> = [
  'all',
  'charging',
  'discharging',
  'idle',
  'low',
  'fault',
  'offline',
];

const CITY_VIEWS: Array<{ label: string; center: [number, number]; zoom: number }> = [
  { label: 'All India', center: [20.2, 77.4], zoom: 5 },
  { label: 'Bengaluru', center: [12.952, 77.685], zoom: 12 },
  { label: 'Pune', center: [18.57, 73.84], zoom: 12 },
  { label: 'Hyderabad', center: [17.443, 78.377], zoom: 12 },
  { label: 'Chennai', center: [13.006, 80.22], zoom: 12 },
  { label: 'Delhi NCR', center: [28.495, 77.089], zoom: 12 },
  { label: 'Mumbai', center: [19.113, 72.87], zoom: 12 },
];

function createBeaconIcon(color: string, pulsing: boolean, size = 14): L.DivIcon {
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div class="nmc-gps-beacon" style="width:${size}px;height:${size}px;color:${color}">
      ${
        pulsing
          ? `<span class="nmc-gps-beacon-ring" style="background:${color};opacity:0.45"></span>`
          : ''
      }
      <span class="nmc-gps-beacon-core" style="width:${Math.round(size * 0.65)}px;height:${Math.round(size * 0.65)}px;background:${color}"></span>
    </div>`,
  });
}

export function FleetGpsMap({
  batteries,
  lowThresholdPct,
  lastUpdatedIso,
  onSelectBattery,
  heightClass = 'h-[430px]',
  title = 'Fleet GPS Tracking',
}: FleetGpsMapProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const mapHostRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [statusFilter, setStatusFilter] = useState<BatteryStatus | 'all'>('all');
  const [activeCity, setActiveCity] = useState<string>('Bengaluru');
  const [searchId, setSearchId] = useState('');
  const [focusedId, setFocusedId] = useState<string | null>(batteries[0]?.id ?? null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const filtered = useMemo(() => {
    const q = searchId.trim().toLowerCase();
    return batteries.filter((b) => {
      const st = getEffectiveStatus(b, lowThresholdPct);
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (
        q &&
        !b.id.toLowerCase().includes(q) &&
        !b.location.city.toLowerCase().includes(q) &&
        !(b.customerName?.toLowerCase().includes(q) ?? false)
      ) {
        return false;
      }
      return true;
    });
  }, [batteries, lowThresholdPct, statusFilter, searchId]);

  const focusedBattery = useMemo(
    () => batteries.find((b) => b.id === focusedId) ?? null,
    [batteries, focusedId]
  );

  // Initialize Leaflet Dark Matter map with automatic OpenStreetMap fallback
  useEffect(() => {
    const host = mapHostRef.current;
    if (!host) return;

    const map = L.map(host, {
      center: [12.952, 77.685], // Start focused on Bengaluru hub so streets & live beacons show immediately!
      zoom: 12,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    const primaryLayer = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 19,
      }
    );

    let fallbackAdded = false;
    primaryLayer.on('tileerror', () => {
      if (!fallbackAdded) {
        fallbackAdded = true;
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map);
      }
    });

    primaryLayer.addTo(map);

    const layer = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = layer;

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(host);

    const initTimer = window.setTimeout(() => map.invalidateSize(), 120);

    return () => {
      window.clearTimeout(initTimer);
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Render pulsing beacons, accuracy circles, and trip telemetry corridors
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    for (let i = 0; i < filtered.length; i++) {
      const b = filtered[i];
      const st = getEffectiveStatus(b, lowThresholdPct);
      const isFocused = b.id === focusedId;
      const color = STATUS_HEX[st];
      const shouldPulse = isFocused || st === 'fault' || (i < 16 && st === 'charging');

      // Show trip polyline for focused battery and active discharging packs
      if ((isFocused || (i < 10 && st === 'discharging')) && b.location.lastTripRoute.length > 1) {
        L.polyline(b.location.lastTripRoute, {
          color,
          weight: isFocused ? 3 : 1.8,
          opacity: isFocused ? 0.85 : 0.35,
          dashArray: '5, 6',
        }).addTo(layer);
      }

      if (shouldPulse) {
        const marker = L.marker([b.location.lat, b.location.lng], {
          icon: createBeaconIcon(color, true, isFocused ? 20 : 15),
          zIndexOffset: isFocused ? 1000 : st === 'fault' ? 600 : 200,
        });

        marker.bindTooltip(
          `<div style="font-size:11px;line-height:1.4"><strong>${b.id}</strong> · ${STATUS_META[st].label}<br/>SOC ${b.soc}% · ${b.terminalVoltage.toFixed(1)} V · ${b.location.hubName}</div>`,
          { direction: 'top', offset: [0, -8] }
        );
        marker.on('click', () => {
          setFocusedId(b.id);
          mapRef.current?.flyTo([b.location.lat, b.location.lng], 14, { duration: 0.6 });
        });
        marker.addTo(layer);
      } else {
        const marker = L.circleMarker([b.location.lat, b.location.lng], {
          radius: 5.5,
          color: '#0B1220',
          fillColor: color,
          fillOpacity: st === 'offline' ? 0.55 : 0.9,
          weight: 1.5,
        });
        marker.bindTooltip(
          `<div style="font-size:11px;line-height:1.4"><strong>${b.id}</strong> · ${STATUS_META[st].label}<br/>SOC ${b.soc}% · ${b.location.city}</div>`,
          { direction: 'top', offset: [0, -6] }
        );
        marker.on('click', () => {
          setFocusedId(b.id);
          mapRef.current?.flyTo([b.location.lat, b.location.lng], 14, { duration: 0.6 });
        });
        marker.addTo(layer);
      }

      if (isFocused) {
        L.circle([b.location.lat, b.location.lng], {
          radius: Math.max(120, b.location.accuracyMeters * 5),
          color,
          fillColor: color,
          fillOpacity: 0.14,
          weight: 1.5,
        }).addTo(layer);
      }
    }
  }, [filtered, lowThresholdPct, focusedId]);

  const handleCityFly = (city: (typeof CITY_VIEWS)[number]) => {
    setActiveCity(city.label);
    mapRef.current?.flyTo(city.center, city.zoom, { duration: 0.85 });
  };

  const handleFitFleet = () => {
    setActiveCity('All India');
    mapRef.current?.flyTo([20.2, 77.4], 5, { duration: 0.8 });
  };

  const handleCentreFocused = () => {
    if (!focusedBattery || !mapRef.current) return;
    mapRef.current.flyTo([focusedBattery.location.lat, focusedBattery.location.lng], 14, {
      duration: 0.6,
    });
  };

  const toggleFullscreen = async () => {
    const el = wrapperRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) await el.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      setIsFullscreen((p) => !p);
    }
  };

  useEffect(() => {
    const onFs = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      window.setTimeout(() => mapRef.current?.invalidateSize(), 120);
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  return (
    <section
      ref={wrapperRef}
      className={`nmc-panel rounded-xl overflow-hidden flex flex-col ${
        isFullscreen ? 'fixed inset-0 z-[75] rounded-none bg-[#080B12]' : ''
      }`}
    >
      {/* Top Bar */}
      <div className="px-4 py-2.5 border-b border-white/[0.07] flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Radio className="w-3.5 h-3.5 text-[#10B981]" />
            <h2 className="text-[13px] font-semibold text-white">{title}</h2>
            <span className="px-2 py-0.5 rounded bg-white/[0.06] border border-white/[0.08] text-[10px] font-medium text-slate-300">
              Illustrative GPS · 1-min fix
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="relative w-40 sm:w-48">
              <Search className="w-3 h-3 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchId}
                onChange={(e) => {
                  setSearchId(e.target.value);
                  const exact = batteries.find(
                    (b) => b.id.toLowerCase() === e.target.value.trim().toLowerCase()
                  );
                  if (exact) {
                    setFocusedId(exact.id);
                    setActiveCity(exact.location.city);
                    mapRef.current?.flyTo([exact.location.lat, exact.location.lng], 14, {
                      duration: 0.6,
                    });
                  }
                }}
                placeholder="Find ID or city..."
                className="w-full h-7 pl-7 pr-6 rounded-md bg-white/[0.05] border border-white/[0.08] text-[11.5px] text-white placeholder:text-slate-500 focus:outline-none focus:border-[#356AE6]"
              />
              {searchId && (
                <button
                  type="button"
                  onClick={() => setSearchId('')}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleFitFleet}
              className="inline-flex items-center gap-1 h-7 px-2 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer"
              title="View all India hubs"
            >
              <Crosshair className="w-3 h-3" />
              <span className="hidden sm:inline">All</span>
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="p-1.5 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-slate-300 hover:text-white cursor-pointer"
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* City Quick-Fly + Status Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 overflow-x-auto max-w-full">
            {CITY_VIEWS.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={() => handleCityFly(c)}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeCity === c.label
                    ? 'bg-[#356AE6] text-white'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 overflow-x-auto max-w-full">
            {STATUS_LIST.map((st) => {
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white/[0.14] text-white'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.05]'
                  }`}
                >
                  {st !== 'all' && (
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: STATUS_HEX[st] }}
                    />
                  )}
                  <span>{st === 'all' ? 'All' : STATUS_META[st].label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive Dark Cartography Map */}
      <div
        className={`relative w-full bg-[#0A0F1A] ${
          isFullscreen ? 'flex-1 min-h-[460px]' : heightClass
        }`}
      >
        <div ref={mapHostRef} className="w-full h-full" />

        {/* Selected Battery Floating Telemetry HUD */}
        {focusedBattery && (
          <div className="animate-popover-in absolute bottom-3 left-3 z-[400] w-[300px] max-w-[calc(100%-24px)] bg-[#0B1220]/92 backdrop-blur-md border border-white/[0.12] rounded-xl shadow-2xl p-3 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-xs text-white">
                    {focusedBattery.id}
                  </span>
                  <StatusBadge
                    status={getEffectiveStatus(focusedBattery, lowThresholdPct)}
                  />
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {focusedBattery.location.hubName}, {focusedBattery.location.city}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFocusedId(null)}
                className="p-0.5 rounded text-slate-500 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-[11px] tabular-nums">
              <div className="p-1.5 rounded-md bg-white/[0.04] border border-white/[0.06]">
                <div className="text-[9.5px] text-slate-500">SOC</div>
                <div className="font-semibold text-white">{focusedBattery.soc}%</div>
              </div>
              <div className="p-1.5 rounded-md bg-white/[0.04] border border-white/[0.06]">
                <div className="text-[9.5px] text-slate-500">Terminal V</div>
                <div className="font-semibold text-white">
                  {formatVoltage(focusedBattery.terminalVoltage)}
                </div>
              </div>
              <div className="p-1.5 rounded-md bg-white/[0.04] border border-white/[0.06]">
                <div className="text-[9.5px] text-slate-500">Current</div>
                <div className="font-semibold text-white">
                  {formatCurrent(focusedBattery.current)}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[10.5px] text-slate-400 tabular-nums">
              <span>
                {focusedBattery.location.lat.toFixed(4)}, {focusedBattery.location.lng.toFixed(4)}
              </span>
              <span>±{focusedBattery.location.accuracyMeters} m</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCentreFocused}
                className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-md bg-white/[0.06] hover:bg-white/[0.11] text-[11px] font-medium text-slate-200 cursor-pointer"
              >
                <Crosshair className="w-3 h-3" />
                Centre
              </button>
              <button
                type="button"
                onClick={() => onSelectBattery(focusedBattery.id)}
                className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-md bg-[#356AE6] hover:bg-[#4779EC] text-[11px] font-semibold text-white cursor-pointer"
              >
                <Eye className="w-3 h-3" />
                Inspect Pack
              </button>
            </div>
          </div>
        )}

        {/* Bottom-right live timestamp pill */}
        <div className="absolute bottom-3 right-3 z-[400] px-2.5 py-1 rounded-md bg-[#0B1220]/85 backdrop-blur-md border border-white/[0.08] text-[10px] text-slate-400 tabular-nums pointer-events-none hidden sm:block">
          {filtered.length} packs · Updated {formatDateTimeIST(lastUpdatedIso)}
        </div>
      </div>
    </section>
  );
}
