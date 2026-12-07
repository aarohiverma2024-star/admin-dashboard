import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Eye,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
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

const CITIES = ['All Cities', 'Bengaluru', 'Pune', 'Hyderabad', 'Chennai', 'Delhi NCR', 'Mumbai'];

const CITY_DISTRICTS: Record<string, Array<{ name: string; x: number; y: number }>> = {
  Bengaluru: [
    { name: 'Indiranagar', x: 34, y: 26 },
    { name: 'Koramangala', x: 46, y: 58 },
    { name: 'Whitefield', x: 76, y: 38 },
    { name: 'HSR Layout', x: 54, y: 76 },
    { name: 'MG Road', x: 24, y: 42 },
  ],
  Pune: [
    { name: 'Hinjewadi Phase 2', x: 26, y: 34 },
    { name: 'Baner', x: 42, y: 48 },
    { name: 'Kharadi Park', x: 74, y: 42 },
    { name: 'Viman Nagar', x: 64, y: 28 },
  ],
  Hyderabad: [
    { name: 'HITEC City', x: 38, y: 42 },
    { name: 'Gachibowli', x: 26, y: 62 },
    { name: 'Madhapur', x: 58, y: 34 },
    { name: 'Jubilee Hills', x: 72, y: 58 },
  ],
  Chennai: [
    { name: 'Guindy EV Yard', x: 44, y: 54 },
    { name: 'T. Nagar', x: 34, y: 32 },
    { name: 'OMR Corridor', x: 68, y: 68 },
    { name: 'Adyar', x: 64, y: 44 },
  ],
  'Delhi NCR': [
    { name: 'Gurugram Cyber Hub', x: 36, y: 56 },
    { name: 'Noida Sec 62', x: 74, y: 44 },
    { name: 'Connaught Place', x: 52, y: 32 },
    { name: 'Dwarka', x: 24, y: 40 },
  ],
  Mumbai: [
    { name: 'Andheri East', x: 44, y: 42 },
    { name: 'BKC Hub', x: 52, y: 62 },
    { name: 'Powai', x: 66, y: 32 },
    { name: 'Bandra West', x: 32, y: 68 },
  ],
};

// Deterministic 0..100 coordinates for clean prototype layout
function projectToCanvas(
  batteries: BatteryPack[],
  activeCity: string
): Map<string, { x: number; y: number }> {
  const result = new Map<string, { x: number; y: number }>();

  if (activeCity === 'All Cities') {
    // Map India lat (8..32) & lng (68..88) cleanly into 10..90% canvas
    const cityAnchors: Record<string, { x: number; y: number }> = {
      'Delhi NCR': { x: 48, y: 22 },
      Mumbai: { x: 28, y: 54 },
      Pune: { x: 35, y: 60 },
      Hyderabad: { x: 54, y: 62 },
      Bengaluru: { x: 48, y: 78 },
      Chennai: { x: 64, y: 76 },
    };
    batteries.forEach((b, idx) => {
      const anchor = cityAnchors[b.location.city] ?? { x: 50, y: 50 };
      const angle = (idx * 137.5 * Math.PI) / 180;
      const radius = 2.2 + ((idx % 7) * 1.15);
      result.set(b.id, {
        x: Math.max(8, Math.min(92, anchor.x + Math.cos(angle) * radius)),
        y: Math.max(10, Math.min(90, anchor.y + Math.sin(angle) * radius)),
      });
    });
    return result;
  }

  // City street-level projection normalized to bounding box
  const cityPacks = batteries.filter((b) => b.location.city === activeCity);
  if (cityPacks.length === 0) return result;

  let minLat = Infinity,
    maxLat = -Infinity,
    minLng = Infinity,
    maxLng = -Infinity;
  for (const b of cityPacks) {
    minLat = Math.min(minLat, b.location.lat);
    maxLat = Math.max(maxLat, b.location.lat);
    minLng = Math.min(minLng, b.location.lng);
    maxLng = Math.max(maxLng, b.location.lng);
  }
  const latSpan = Math.max(0.015, maxLat - minLat);
  const lngSpan = Math.max(0.015, maxLng - minLng);

  for (const b of cityPacks) {
    const nx = ((b.location.lng - minLng) / lngSpan) * 72 + 14;
    const ny = (1 - (b.location.lat - minLat) / latSpan) * 68 + 16;
    result.set(b.id, { x: nx, y: ny });
  }
  return result;
}

export function FleetGpsMap({
  batteries,
  lowThresholdPct,
  lastUpdatedIso,
  onSelectBattery,
  heightClass = 'h-[370px]',
  title = 'Fleet GPS Tracking',
}: FleetGpsMapProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  const [activeCity, setActiveCity] = useState<string>('Bengaluru');
  const [statusFilter, setStatusFilter] = useState<BatteryStatus | 'all'>('all');
  const [searchId, setSearchId] = useState('');
  const [focusedId, setFocusedId] = useState<string | null>(batteries[0]?.id ?? null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ mx: number; my: number; px: number; py: number } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const filtered = useMemo(() => {
    const q = searchId.trim().toLowerCase();
    return batteries.filter((b) => {
      if (activeCity !== 'All Cities' && b.location.city !== activeCity) return false;
      const st = getEffectiveStatus(b, lowThresholdPct);
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (
        q &&
        !b.id.toLowerCase().includes(q) &&
        !b.location.city.toLowerCase().includes(q) &&
        !b.location.hubName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [batteries, activeCity, lowThresholdPct, statusFilter, searchId]);

  const coordsMap = useMemo(
    () => projectToCanvas(filtered, activeCity),
    [filtered, activeCity]
  );

  const focusedBattery = useMemo(
    () => batteries.find((b) => b.id === focusedId) ?? null,
    [batteries, focusedId]
  );

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleCitySelect = (city: string) => {
    setActiveCity(city);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    const firstInCity =
      city === 'All Cities'
        ? batteries[0]
        : batteries.find((b) => b.location.city === city);
    if (firstInCity) setFocusedId(firstInCity.id);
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
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const districts =
    activeCity === 'All Cities'
      ? [
          { name: 'Delhi NCR', x: 48, y: 16 },
          { name: 'Mumbai', x: 25, y: 50 },
          { name: 'Pune', x: 35, y: 65 },
          { name: 'Hyderabad', x: 56, y: 58 },
          { name: 'Bengaluru', x: 46, y: 84 },
          { name: 'Chennai', x: 66, y: 81 },
        ]
      : CITY_DISTRICTS[activeCity] ?? [];

  const focusedPos = focusedBattery ? coordsMap.get(focusedBattery.id) : undefined;

  return (
    <section
      ref={wrapperRef}
      className={`nmc-panel rounded-xl overflow-hidden flex flex-col ${
        isFullscreen ? 'fixed inset-0 z-[75] rounded-none bg-white' : ''
      }`}
    >
      {/* Header & Controls */}
      <div className="px-4 py-3 border-b border-[#EFF2F7] flex flex-col gap-2 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Radio className="w-3.5 h-3.5 text-[#10B981]" />
            <h2 className="text-[13.5px] font-semibold text-[#101B2D]">{title}</h2>
            <span className="px-2 py-0.5 rounded bg-[#F6F8FB] border border-[#E6EAF0] text-[10.5px] font-medium text-[#536278]">
              Prototype Map · 1-min GNSS fix
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="relative w-36 sm:w-44">
              <Search className="w-3 h-3 text-[#8492A6] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchId}
                onChange={(e) => {
                  setSearchId(e.target.value);
                  const exact = batteries.find(
                    (b) => b.id.toLowerCase() === e.target.value.trim().toLowerCase()
                  );
                  if (exact) {
                    setActiveCity(exact.location.city);
                    setFocusedId(exact.id);
                  }
                }}
                placeholder="Find Battery ID..."
                className="w-full h-7 pl-7 pr-6 rounded-md bg-[#F6F8FB] border border-[#E6EAF0] text-[11.5px] text-[#101B2D] placeholder:text-[#8492A6] focus:outline-none focus:bg-white focus:border-[#356AE6]"
              />
              {searchId && (
                <button
                  type="button"
                  onClick={() => setSearchId('')}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#8492A6] hover:text-[#101B2D]"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleResetView}
              className="inline-flex items-center gap-1 h-7 px-2 rounded-md bg-white hover:bg-[#F6F8FB] border border-[#E6EAF0] text-[11px] font-medium text-[#536278] hover:text-[#101B2D] cursor-pointer"
              title="Reset zoom & pan"
            >
              <Crosshair className="w-3 h-3" />
              <span className="hidden sm:inline">Reset</span>
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="p-1.5 rounded-md bg-white hover:bg-[#F6F8FB] border border-[#E6EAF0] text-[#536278] hover:text-[#101B2D] cursor-pointer"
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* City Switcher + Status Filter Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 overflow-x-auto max-w-full">
            {CITIES.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => handleCitySelect(city)}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeCity === city
                    ? 'bg-[#101B2D] text-white'
                    : 'text-[#536278] hover:text-[#101B2D] hover:bg-[#F6F8FB]'
                }`}
              >
                {city}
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
                      ? 'bg-[#EFF4FF] text-[#2857C8]'
                      : 'text-[#8492A6] hover:text-[#101B2D] hover:bg-[#F6F8FB]'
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

      {/* Interactive Self-Contained Vector Prototype Map Canvas (ZERO API Watermark) */}
      <div
        className={`relative w-full overflow-hidden select-none bg-[#EEF3F9] ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        } ${isFullscreen ? 'flex-1 min-h-[460px]' : heightClass}`}
        onMouseDown={(e) => {
          setDragging(true);
          dragStartRef.current = { mx: e.clientX, my: e.clientY, px: pan.x, py: pan.y };
        }}
        onMouseMove={(e) => {
          if (!dragging || !dragStartRef.current) return;
          setPan({
            x: dragStartRef.current.px + (e.clientX - dragStartRef.current.mx),
            y: dragStartRef.current.py + (e.clientY - dragStartRef.current.my),
          });
        }}
        onMouseUp={() => {
          setDragging(false);
          dragStartRef.current = null;
        }}
        onMouseLeave={() => {
          setDragging(false);
          dragStartRef.current = null;
        }}
      >
        {/* Pannable / Zoomable Map Layer */}
        <div
          className="absolute inset-0 transition-transform duration-150 ease-out"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
          }}
        >
          {/* Crisp Apple/Linear-style Vector Cartography SVG */}
          <svg
            viewBox="0 0 1000 600"
            preserveAspectRatio="xMidYMid slice"
            className="w-full h-full"
          >
            {/* Base Land */}
            <rect width="1000" height="600" fill="#F1F5FA" />

            {/* Subtle Parks / Green Zones */}
            <path
              d="M110,90 Q175,65 215,115 Q245,165 180,195 Q115,190 95,140 Z"
              fill="#E2F2E8"
            />
            <path
              d="M710,360 Q790,340 835,410 Q815,490 735,475 Q685,435 710,360 Z"
              fill="#E2F2E8"
            />
            <path
              d="M420,440 Q480,425 510,468 Q480,520 420,505 Z"
              fill="#E2F2E8"
            />

            {/* Subtle Water Body / Lake */}
            <path
              d="M660,115 Q740,90 785,145 Q770,210 695,215 Q635,195 660,115 Z"
              fill="#DCEBFA"
            />
            <path
              d="M160,410 Q230,390 265,445 Q235,515 170,490 Z"
              fill="#DCEBFA"
            />

            {/* Secondary Street Grid */}
            <g stroke="#E3E9F2" strokeWidth="1.6" fill="none">
              <path d="M0,120 L1000,135" />
              <path d="M0,220 L1000,205" />
              <path d="M0,330 L1000,345" />
              <path d="M0,450 L1000,430" />
              <path d="M180,0 L165,600" />
              <path d="M350,0 L375,600" />
              <path d="M540,0 L520,600" />
              <path d="M720,0 L745,600" />
              <path d="M875,0 L860,600" />
            </g>

            {/* Primary Arterial Highways & Ring Road */}
            <g stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" fill="none">
              <path d="M-20,490 C220,390 420,310 640,260 C790,225 900,150 1020,105" />
              <path d="M120,-20 C240,160 360,290 520,410 C640,500 760,550 860,620" />
              <ellipse cx="490" cy="300" rx="280" ry="175" />
            </g>
            <g stroke="#D5DFEC" strokeWidth="1.5" strokeLinecap="round" fill="none">
              <path d="M-20,490 C220,390 420,310 640,260 C790,225 900,150 1020,105" />
              <path d="M120,-20 C240,160 360,290 520,410 C640,500 760,550 860,620" />
              <ellipse cx="490" cy="300" rx="280" ry="175" />
            </g>

            {/* Active Trip Route Polyline for Focused Battery */}
            {focusedPos && (
              <g>
                <path
                  d={`M ${focusedPos.x * 10 - 115} ${focusedPos.y * 6 + 62} Q ${
                    focusedPos.x * 10 - 52
                  } ${focusedPos.y * 6 + 52} ${focusedPos.x * 10} ${focusedPos.y * 6}`}
                  fill="none"
                  stroke="#356AE6"
                  strokeWidth="3"
                  strokeDasharray="6 6"
                  strokeLinecap="round"
                  opacity="0.85"
                />
                <circle
                  cx={focusedPos.x * 10 - 115}
                  cy={focusedPos.y * 6 + 62}
                  r="5.5"
                  fill="#FFFFFF"
                  stroke="#10B981"
                  strokeWidth="2.5"
                />
                {/* GPS Accuracy Halo */}
                <circle
                  cx={focusedPos.x * 10}
                  cy={focusedPos.y * 6}
                  r="34"
                  fill="rgba(53, 106, 230, 0.12)"
                  stroke="rgba(53, 106, 230, 0.45)"
                  strokeWidth="1.5"
                />
              </g>
            )}
          </svg>

          {/* Clean Neighborhood / City Labels */}
          {districts.map((d) => (
            <div
              key={d.name}
              style={{ left: `${d.x}%`, top: `${d.y}%` }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8492A6]/90 whitespace-nowrap"
            >
              {d.name}
            </div>
          ))}

          {/* Interactive Status-Colored Battery Markers */}
          {filtered.map((b) => {
            const pos = coordsMap.get(b.id);
            if (!pos) return null;
            const st = getEffectiveStatus(b, lowThresholdPct);
            const color = STATUS_HEX[st];
            const isFocused = b.id === focusedId;
            const shouldPulse = isFocused || st === 'fault';

            return (
              <button
                key={b.id}
                type="button"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setFocusedId(b.id);
                }}
                style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                title={`${b.id} · ${STATUS_META[st].label} · ${b.soc}% SOC`}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-transform ${
                  isFocused ? 'z-30 scale-125' : st === 'fault' ? 'z-20' : 'z-10 hover:scale-125'
                }`}
              >
                <div
                  className="nmc-gps-beacon"
                  style={{
                    width: isFocused ? 18 : 13,
                    height: isFocused ? 18 : 13,
                    color,
                  }}
                >
                  {shouldPulse && (
                    <span
                      className="nmc-gps-beacon-ring"
                      style={{ backgroundColor: color, opacity: 0.4 }}
                    />
                  )}
                  <span
                    className="nmc-gps-beacon-core"
                    style={{
                      width: isFocused ? 12 : 9,
                      height: isFocused ? 12 : 9,
                      backgroundColor: color,
                      opacity: st === 'offline' ? 0.65 : 1,
                    }}
                  />
                </div>

                {/* Hover / Focused ID pill */}
                <span
                  className={`pointer-events-none absolute left-1/2 -translate-x-1/2 -top-6 px-1.5 py-0.5 rounded bg-[#101B2D] text-white font-mono text-[9.5px] font-medium whitespace-nowrap shadow-sm transition-opacity ${
                    isFocused ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                  }`}
                >
                  {b.id}
                </span>
              </button>
            );
          })}
        </div>

        {/* Zoom Controls (Top-Right) */}
        <div className="absolute top-3 right-3 z-30 flex flex-col bg-white border border-[#E6EAF0] rounded-lg shadow-xs overflow-hidden">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.25).toFixed(2))))}
            className="p-1.5 text-[#101B2D] hover:bg-[#F6F8FB] border-b border-[#EFF2F7] cursor-pointer"
            title="Zoom in"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.25).toFixed(2))))}
            className="p-1.5 text-[#101B2D] hover:bg-[#F6F8FB] cursor-pointer"
            title="Zoom out"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Floating Selected Battery Card */}
        {focusedBattery && (
          <div
            onMouseDown={(e) => e.stopPropagation()}
            className="animate-popover-in absolute bottom-3 left-3 z-30 w-[280px] max-w-[calc(100%-24px)] bg-white/95 backdrop-blur-sm border border-[#E6EAF0] rounded-xl shadow-lg p-3 space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-xs text-[#101B2D]">
                    {focusedBattery.id}
                  </span>
                  <StatusBadge
                    status={getEffectiveStatus(focusedBattery, lowThresholdPct)}
                  />
                </div>
                <div className="text-[11px] text-[#536278] mt-0.5">
                  {focusedBattery.location.hubName}, {focusedBattery.location.city}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFocusedId(null)}
                className="p-0.5 rounded text-[#8492A6] hover:text-[#101B2D] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-[11px] tabular-nums">
              <div className="p-1.5 rounded-md bg-[#F6F8FB]">
                <div className="text-[9.5px] text-[#8492A6]">SOC</div>
                <div className="font-semibold text-[#101B2D]">{focusedBattery.soc}%</div>
              </div>
              <div className="p-1.5 rounded-md bg-[#F6F8FB]">
                <div className="text-[9.5px] text-[#8492A6]">Terminal V</div>
                <div className="font-semibold text-[#101B2D]">
                  {formatVoltage(focusedBattery.terminalVoltage)}
                </div>
              </div>
              <div className="p-1.5 rounded-md bg-[#F6F8FB]">
                <div className="text-[9.5px] text-[#8492A6]">Current</div>
                <div className="font-semibold text-[#101B2D]">
                  {formatCurrent(focusedBattery.current)}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[10.5px] text-[#8492A6] tabular-nums">
              <span>
                {focusedBattery.location.lat.toFixed(4)}, {focusedBattery.location.lng.toFixed(4)}
              </span>
              <span>±{focusedBattery.location.accuracyMeters} m</span>
            </div>

            <button
              type="button"
              onClick={() => onSelectBattery(focusedBattery.id)}
              className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-[#356AE6] hover:bg-[#2857C8] text-[11.5px] font-semibold text-white cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              Open Battery Details
            </button>
          </div>
        )}

        {/* Bottom-right pack count */}
        <div className="absolute bottom-3 right-3 z-20 px-2.5 py-1 rounded-md bg-white/90 border border-[#E6EAF0] text-[10.5px] text-[#536278] tabular-nums pointer-events-none hidden sm:block">
          {filtered.length} packs · {formatDateTimeIST(lastUpdatedIso)}
        </div>
      </div>
    </section>
  );
}
