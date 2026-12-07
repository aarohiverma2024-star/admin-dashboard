import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Crosshair,
  Eye,
  Maximize2,
  Minimize2,
  Navigation,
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

export function FleetGpsMap({
  batteries,
  lowThresholdPct,
  lastUpdatedIso,
  onSelectBattery,
  heightClass = 'h-[400px]',
  title = 'Fleet GPS Tracking Map',
}: FleetGpsMapProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const mapHostRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [statusFilter, setStatusFilter] = useState<BatteryStatus | 'all'>('all');
  const [searchId, setSearchId] = useState('');
  const [focusedId, setFocusedId] = useState<string | null>(null);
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

  // Initialize Leaflet map once
  useEffect(() => {
    const host = mapHostRef.current;
    if (!host) return;

    const map = L.map(host, {
      center: [18.52, 77.6],
      zoom: 5,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);

    const layer = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = layer;

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(host);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Render filtered markers
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    for (const b of filtered) {
      const st = getEffectiveStatus(b, lowThresholdPct);
      const isFocused = b.id === focusedId;
      const color = STATUS_HEX[st];

      const marker = L.circleMarker([b.location.lat, b.location.lng], {
        radius: isFocused ? 9 : st === 'fault' ? 7.5 : 6,
        color: isFocused ? '#101B2D' : '#FFFFFF',
        fillColor: color,
        fillOpacity: st === 'offline' ? 0.6 : 0.92,
        weight: isFocused ? 3 : 2,
      });

      marker.bindTooltip(
        `<div style="font-size:11px;font-family:Inter,sans-serif"><strong>${b.id}</strong> · ${STATUS_META[st].label}<br/>SOC ${b.soc}% · ${b.location.city}</div>`,
        { direction: 'top', offset: [0, -6] }
      );

      marker.on('click', () => {
        setFocusedId(b.id);
        mapRef.current?.flyTo([b.location.lat, b.location.lng], 13, { duration: 0.65 });
      });

      marker.addTo(layer);

      if (isFocused) {
        L.circle([b.location.lat, b.location.lng], {
          radius: b.location.accuracyMeters,
          color,
          fillColor: color,
          fillOpacity: 0.14,
          weight: 1.5,
        }).addTo(layer);
      }
    }
  }, [filtered, lowThresholdPct, focusedId]);

  const handleFitFleet = () => {
    const map = mapRef.current;
    if (!map || filtered.length === 0) return;
    const bounds = L.latLngBounds(filtered.map((b) => [b.location.lat, b.location.lng]));
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 12 });
    setFocusedId(null);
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
      className={`bg-white border border-[#E4E9F1] rounded-xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden flex flex-col ${
        isFullscreen ? 'fixed inset-0 z-[75] rounded-none' : ''
      }`}
    >
      {/* Header & Controls */}
      <div className="px-4 py-3.5 border-b border-[#E4E9F1] flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Navigation className="w-4 h-4 text-[#356AE6]" />
            <h2 className="text-sm font-semibold text-[#101B2D]">{title}</h2>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[#5B6B82] text-[10.5px] font-medium">
              Illustrative Coordinates · 1-min GNSS fix
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-[#8795A8] tabular-nums hidden md:inline">
              Last updated: {formatDateTimeIST(lastUpdatedIso)}
            </span>
            <button
              type="button"
              onClick={handleFitFleet}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E4E9F1] bg-white hover:bg-slate-50 text-xs font-medium text-[#101B2D] cursor-pointer"
              title="Fit all visible fleet markers"
            >
              <Crosshair className="w-3.5 h-3.5 text-[#5B6B82]" />
              <span>Fit Fleet</span>
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="p-1.5 rounded-lg border border-[#E4E9F1] bg-white hover:bg-slate-50 text-[#5B6B82] hover:text-[#101B2D] cursor-pointer"
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Search & Status Filter Strip */}
        <div className="flex flex-wrap items-center gap-2 justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_LIST.map((st) => {
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#101B2D] text-white border-[#101B2D]'
                      : 'bg-white text-[#5B6B82] border-[#E4E9F1] hover:text-[#101B2D]'
                  }`}
                >
                  {st !== 'all' && (
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: STATUS_HEX[st] }}
                    />
                  )}
                  <span>{st === 'all' ? `All (${batteries.length})` : STATUS_META[st].label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-[#8795A8] absolute left-2.5 top-1/2 -translate-y-1/2" />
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
                  mapRef.current?.flyTo([exact.location.lat, exact.location.lng], 13, {
                    duration: 0.6,
                  });
                }
              }}
              placeholder="Find Battery ID or city..."
              className="w-full h-8 pl-8 pr-7 rounded-lg bg-[#F4F6FA] border border-[#E4E9F1] text-xs text-[#101B2D] focus:outline-none focus:bg-white focus:border-[#356AE6]"
            />
            {searchId && (
              <button
                type="button"
                onClick={() => setSearchId('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8795A8] hover:text-[#101B2D]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Map Viewport + Floating Selected Marker Card */}
      <div className={`relative w-full bg-slate-100 ${isFullscreen ? 'flex-1' : heightClass}`}>
        <div ref={mapHostRef} className="w-full h-full" />

        {focusedBattery && (
          <div className="absolute bottom-4 left-4 z-[400] w-[320px] max-w-[calc(100%-32px)] bg-white/95 backdrop-blur-xs border border-[#E4E9F1] rounded-xl shadow-lg p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-sm text-[#101B2D]">
                    {focusedBattery.id}
                  </span>
                  <StatusBadge
                    status={getEffectiveStatus(focusedBattery, lowThresholdPct)}
                  />
                </div>
                <div className="text-[11px] text-[#5B6B82] mt-0.5">
                  {focusedBattery.location.hubName}, {focusedBattery.location.city}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFocusedId(null)}
                className="p-1 rounded text-[#8795A8] hover:text-[#101B2D] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
              <div className="p-2 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
                <div className="text-[10px] text-[#8795A8]">SOC</div>
                <div className="font-bold text-[#101B2D]">{focusedBattery.soc}%</div>
              </div>
              <div className="p-2 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
                <div className="text-[10px] text-[#8795A8]">Terminal V</div>
                <div className="font-bold text-[#101B2D]">
                  {formatVoltage(focusedBattery.terminalVoltage)}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
                <div className="text-[10px] text-[#8795A8]">Current</div>
                <div className="font-bold text-[#101B2D]">
                  {formatCurrent(focusedBattery.current)}
                </div>
              </div>
            </div>

            <div className="text-[11px] text-[#5B6B82] flex items-center justify-between tabular-nums">
              <span>
                {focusedBattery.location.isLiveFix ? 'Last Known (Demo)' : 'Offline · Last Known'}
              </span>
              <span>±{focusedBattery.location.accuracyMeters} m</span>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleCentreFocused}
                className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg border border-[#E4E9F1] bg-white hover:bg-slate-50 text-xs font-medium text-[#101B2D] cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5" />
                Centre
              </button>
              <button
                type="button"
                onClick={() => onSelectBattery(focusedBattery.id)}
                className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#356AE6] hover:bg-[#2958C7] text-xs font-semibold text-white cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                Open Details
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
