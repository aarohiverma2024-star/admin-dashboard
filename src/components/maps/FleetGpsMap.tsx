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
  Zap,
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

interface CityOverlayMeta {
  highways: Array<{ label: string; x: number; y: number }>;
  districts: Array<{ name: string; x: number; y: number }>;
  depots: Array<{ name: string; x: number; y: number }>;
}

const CITY_META: Record<string, CityOverlayMeta> = {
  Bengaluru: {
    highways: [
      { label: 'NH-44', x: 52, y: 15 },
      { label: 'ORR', x: 78, y: 55 },
      { label: 'SH-35', x: 24, y: 74 },
    ],
    districts: [
      { name: 'Indiranagar', x: 38, y: 24 },
      { name: 'Koramangala', x: 46, y: 54 },
      { name: 'Whitefield', x: 79, y: 34 },
      { name: 'HSR Layout', x: 56, y: 77 },
      { name: 'MG Road', x: 22, y: 38 },
      { name: 'Bellandur', x: 68, y: 62 },
    ],
    depots: [
      { name: 'Koramangala Depot', x: 44, y: 50 },
      { name: 'Whitefield Hub', x: 76, y: 38 },
    ],
  },
  Pune: {
    highways: [
      { label: 'NH-48', x: 30, y: 20 },
      { label: 'NH-60', x: 64, y: 18 },
    ],
    districts: [
      { name: 'Hinjewadi Phase 2', x: 25, y: 34 },
      { name: 'Baner', x: 42, y: 48 },
      { name: 'Kharadi Park', x: 76, y: 42 },
      { name: 'Viman Nagar', x: 65, y: 26 },
      { name: 'Shivajinagar', x: 48, y: 66 },
    ],
    depots: [
      { name: 'Hinjewadi Hub', x: 28, y: 38 },
      { name: 'Kharadi Park', x: 74, y: 46 },
    ],
  },
  Hyderabad: {
    highways: [
      { label: 'ORR', x: 22, y: 52 },
      { label: 'NH-65', x: 58, y: 18 },
    ],
    districts: [
      { name: 'HITEC City', x: 38, y: 42 },
      { name: 'Gachibowli', x: 25, y: 64 },
      { name: 'Madhapur', x: 56, y: 32 },
      { name: 'Jubilee Hills', x: 74, y: 56 },
    ],
    depots: [{ name: 'HITEC Station', x: 41, y: 45 }],
  },
  Chennai: {
    highways: [
      { label: 'NH-48', x: 28, y: 48 },
      { label: 'OMR', x: 72, y: 66 },
    ],
    districts: [
      { name: 'Guindy EV Yard', x: 44, y: 54 },
      { name: 'T. Nagar', x: 36, y: 30 },
      { name: 'Adyar', x: 64, y: 44 },
      { name: 'Velachery', x: 52, y: 74 },
    ],
    depots: [{ name: 'Guindy Yard', x: 46, y: 52 }],
  },
  'Delhi NCR': {
    highways: [
      { label: 'NH-48', x: 34, y: 62 },
      { label: 'DND', x: 68, y: 46 },
    ],
    districts: [
      { name: 'Gurugram Cyber Hub', x: 35, y: 58 },
      { name: 'Noida Sec 62', x: 76, y: 42 },
      { name: 'Connaught Place', x: 52, y: 30 },
      { name: 'Dwarka', x: 22, y: 42 },
    ],
    depots: [{ name: 'Cyber Hub EV', x: 38, y: 55 }],
  },
  Mumbai: {
    highways: [
      { label: 'WEH', x: 42, y: 24 },
      { label: 'EEH', x: 68, y: 52 },
    ],
    districts: [
      { name: 'Andheri East', x: 44, y: 42 },
      { name: 'BKC Hub', x: 52, y: 64 },
      { name: 'Powai', x: 66, y: 30 },
      { name: 'Bandra West', x: 30, y: 70 },
    ],
    depots: [{ name: 'Andheri Depot', x: 46, y: 45 }],
  },
};

// Precomputed urban block footprints for rich architectural street map texture
const CITY_BLOCKS = [
  { x: 65, y: 55, w: 68, h: 42 },
  { x: 155, y: 60, w: 82, h: 38 },
  { x: 265, y: 48, w: 74, h: 48 },
  { x: 390, y: 62, w: 92, h: 36 },
  { x: 545, y: 55, w: 76, h: 44 },
  { x: 645, y: 52, w: 65, h: 38 },
  { x: 820, y: 65, w: 95, h: 45 },
  { x: 72, y: 145, w: 78, h: 52 },
  { x: 270, y: 148, w: 66, h: 44 },
  { x: 392, y: 142, w: 88, h: 50 },
  { x: 535, y: 150, w: 72, h: 42 },
  { x: 815, y: 155, w: 88, h: 48 },
  { x: 68, y: 245, w: 84, h: 56 },
  { x: 185, y: 252, w: 62, h: 46 },
  { x: 388, y: 242, w: 95, h: 54 },
  { x: 542, y: 248, w: 84, h: 48 },
  { x: 668, y: 252, w: 76, h: 52 },
  { x: 825, y: 255, w: 86, h: 48 },
  { x: 75, y: 360, w: 72, h: 48 },
  { x: 275, y: 365, w: 82, h: 52 },
  { x: 398, y: 362, w: 78, h: 46 },
  { x: 552, y: 358, w: 90, h: 50 },
  { x: 845, y: 365, w: 78, h: 52 },
  { x: 280, y: 472, w: 92, h: 48 },
  { x: 558, y: 478, w: 86, h: 46 },
  { x: 842, y: 482, w: 84, h: 50 },
];

function projectToCanvas(
  batteries: BatteryPack[],
  activeCity: string
): Map<string, { x: number; y: number }> {
  const result = new Map<string, { x: number; y: number }>();

  if (activeCity === 'All Cities') {
    const cityAnchors: Record<string, { x: number; y: number }> = {
      'Delhi NCR': { x: 47, y: 22 },
      Mumbai: { x: 27, y: 54 },
      Pune: { x: 34, y: 61 },
      Hyderabad: { x: 52, y: 61 },
      Bengaluru: { x: 46, y: 78 },
      Chennai: { x: 61, y: 76 },
    };
    batteries.forEach((b, idx) => {
      const anchor = cityAnchors[b.location.city] ?? { x: 50, y: 50 };
      const angle = (idx * 137.5 * Math.PI) / 180;
      const radius = 1.8 + (idx % 6) * 1.1;
      result.set(b.id, {
        x: Math.max(10, Math.min(90, anchor.x + Math.cos(angle) * radius)),
        y: Math.max(12, Math.min(88, anchor.y + Math.sin(angle) * radius)),
      });
    });
    return result;
  }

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
    const nx = ((b.location.lng - minLng) / lngSpan) * 68 + 16;
    const ny = (1 - (b.location.lat - minLat) / latSpan) * 64 + 18;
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

  const cityMeta = CITY_META[activeCity];
  const focusedPos = focusedBattery ? coordsMap.get(focusedBattery.id) : undefined;
  const focusedStatus = focusedBattery
    ? getEffectiveStatus(focusedBattery, lowThresholdPct)
    : null;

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

      {/* Rich Apple-Maps-Grade Light Architectural Prototype Map */}
      <div
        className={`relative w-full overflow-hidden select-none bg-[#ECF1F8] ${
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
        <div
          className="absolute inset-0 transition-transform duration-150 ease-out"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
          }}
        >
          {activeCity === 'All Cities' ? (
            /* India Regional Fleet Corridor Map */
            <svg
              viewBox="0 0 1000 600"
              preserveAspectRatio="xMidYMid slice"
              className="w-full h-full"
            >
              <defs>
                <pattern id="indiaGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path
                    d="M 40 0 L 0 0 0 40"
                    fill="none"
                    stroke="#E1E8F2"
                    strokeWidth="0.8"
                  />
                </pattern>
              </defs>
              <rect width="1000" height="600" fill="#E8F0FA" />
              <rect width="1000" height="600" fill="url(#indiaGrid)" />

              {/* Stylized India Landmass Contour */}
              <path
                d="M415,48 L505,58 L565,112 L620,170 L695,210 L755,245 L725,310 L655,365 L625,445 L565,525 L495,575 L445,540 L405,460 L345,395 L265,335 L240,265 L295,215 L360,150 Z"
                fill="#F7F9FC"
                stroke="#CFDCEB"
                strokeWidth="2.5"
              />

              {/* Inter-City EV Logistics Corridors (Animated) */}
              <g
                fill="none"
                stroke="#356AE6"
                strokeWidth="2"
                strokeDasharray="6 7"
                opacity="0.45"
                className="animate-route-flow"
              >
                <path d="M470,132 Q360,210 270,324" />
                <path d="M270,324 L340,366 L520,366 L460,468 L610,456" />
                <path d="M470,132 Q515,245 520,366" />
                <path d="M340,366 Q410,425 460,468" />
              </g>
            </svg>
          ) : (
            /* Rich Architectural Street-Level City Map */
            <svg
              viewBox="0 0 1000 600"
              preserveAspectRatio="xMidYMid slice"
              className="w-full h-full"
            >
              {/* Base Urban Ground */}
              <rect width="1000" height="600" fill="#F3F6FA" />

              {/* Urban Block Footprints */}
              <g fill="#E9EFF6" stroke="#E0E8F2" strokeWidth="1">
                {CITY_BLOCKS.map((blk, i) => (
                  <rect
                    key={i}
                    x={blk.x}
                    y={blk.y}
                    width={blk.w}
                    height={blk.h}
                    rx="6"
                  />
                ))}
              </g>

              {/* Lush Park Zones */}
              <g fill="#DCF2E4" stroke="#C5E6D1" strokeWidth="1.2">
                <path d="M168,132 Q225,108 258,154 Q278,205 222,226 Q165,218 154,174 Z" />
                <path d="M685,355 Q765,335 810,398 Q795,472 722,462 Q668,425 685,355 Z" />
                <path d="M412,448 Q468,430 505,475 Q478,522 415,508 Z" />
              </g>

              {/* Contoured Lakes & Waterways */}
              <g fill="#CEE4FA" stroke="#B4D4F5" strokeWidth="1.5">
                <path d="M640,108 Q725,84 778,142 Q768,208 692,214 Q624,195 640,108 Z" />
                <path d="M135,418 Q210,395 252,452 Q224,522 152,498 Z" />
              </g>

              {/* Fine Local Street Grid */}
              <g stroke="#FFFFFF" strokeWidth="2.5" fill="none">
                <path d="M0,115 L1000,122" />
                <path d="M0,222 L1000,214" />
                <path d="M0,336 L1000,342" />
                <path d="M0,452 L1000,444" />
                <path d="M0,545 L1000,538" />
                <path d="M150,0 L142,600" />
                <path d="M258,0 L264,600" />
                <path d="M376,0 L382,600" />
                <path d="M528,0 L520,600" />
                <path d="M652,0 L664,600" />
                <path d="M808,0 L800,600" />
                <path d="M925,0 L932,600" />
              </g>

              {/* Primary Arterial Avenues (White + Crisp Slate Casing) */}
              <g stroke="#D4DFEC" strokeWidth="9.5" strokeLinecap="round" fill="none">
                <path d="M-20,488 C210,392 410,312 640,258 C795,222 905,148 1020,102" />
                <path d="M115,-20 C235,155 355,288 518,412 C645,508 765,555 870,620" />
                <path d="M-20,185 C260,192 520,248 1020,295" />
              </g>
              <g stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" fill="none">
                <path d="M-20,488 C210,392 410,312 640,258 C795,222 905,148 1020,102" />
                <path d="M115,-20 C235,155 355,288 518,412 C645,508 765,555 870,620" />
                <path d="M-20,185 C260,192 520,248 1020,295" />
              </g>

              {/* Outer Ring Road Expressway (Apple-Maps Amber-Cream Highway Casing) */}
              <ellipse
                cx="495"
                cy="302"
                rx="295"
                ry="184"
                fill="none"
                stroke="#E5CF94"
                strokeWidth="10"
              />
              <ellipse
                cx="495"
                cy="302"
                rx="295"
                ry="184"
                fill="none"
                stroke="#FFF7DA"
                strokeWidth="7"
              />

              {/* Subtle Metro Corridor */}
              <path
                d="M90,565 Q340,390 545,275 T940,75"
                fill="none"
                stroke="#93C5FD"
                strokeWidth="2"
                strokeDasharray="4 6"
                opacity="0.7"
              />

              {/* Live Animated Trip Route + GPS Accuracy Circle for Focused Battery */}
              {focusedPos && (
                <g>
                  <path
                    d={`M ${focusedPos.x * 10 - 125} ${focusedPos.y * 6 + 68} Q ${
                      focusedPos.x * 10 - 58
                    } ${focusedPos.y * 6 + 52} ${focusedPos.x * 10} ${focusedPos.y * 6}`}
                    fill="none"
                    stroke="#356AE6"
                    strokeWidth="3.5"
                    strokeDasharray="7 6"
                    strokeLinecap="round"
                    className="animate-route-flow"
                  />
                  <circle
                    cx={focusedPos.x * 10 - 125}
                    cy={focusedPos.y * 6 + 68}
                    r="5.5"
                    fill="#FFFFFF"
                    stroke="#10B981"
                    strokeWidth="2.8"
                  />
                  <circle
                    cx={focusedPos.x * 10}
                    cy={focusedPos.y * 6}
                    r="38"
                    fill="rgba(53, 106, 230, 0.12)"
                    stroke="rgba(53, 106, 230, 0.45)"
                    strokeWidth="1.5"
                  />
                </g>
              )}
            </svg>
          )}

          {/* Highway Route Shields */}
          {cityMeta?.highways.map((hw) => (
            <div
              key={hw.label}
              style={{ left: `${hw.x}%`, top: `${hw.y}%` }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-white/95 border border-[#D8C690] text-[9px] font-bold text-[#7C5D12] shadow-2xs"
            >
              {hw.label}
            </div>
          ))}

          {/* Charging Depot Landmark Badges */}
          {cityMeta?.depots.map((dp) => (
            <div
              key={dp.name}
              style={{ left: `${dp.x}%`, top: `${dp.y}%` }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-50/95 border border-emerald-200 text-[9.5px] font-semibold text-emerald-800 shadow-2xs whitespace-nowrap"
            >
              <Zap className="w-2.5 h-2.5 text-[#10B981]" />
              {dp.name}
            </div>
          ))}

          {/* Neighborhood / City Labels */}
          {(activeCity === 'All Cities'
            ? [
                { name: 'Delhi NCR', x: 47, y: 15 },
                { name: 'Mumbai', x: 24, y: 49 },
                { name: 'Pune', x: 34, y: 67 },
                { name: 'Hyderabad', x: 55, y: 56 },
                { name: 'Bengaluru', x: 44, y: 84 },
                { name: 'Chennai', x: 64, y: 81 },
              ]
            : cityMeta?.districts ?? []
          ).map((d) => (
            <div
              key={d.name}
              style={{ left: `${d.x}%`, top: `${d.y}%` }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-[10px] font-semibold uppercase tracking-[0.09em] text-[#64748B]/85 whitespace-nowrap drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]"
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
                    width: isFocused ? 20 : 13,
                    height: isFocused ? 20 : 13,
                    color,
                  }}
                >
                  {shouldPulse && (
                    <span
                      className="nmc-gps-beacon-ring"
                      style={{ backgroundColor: color, opacity: 0.45 }}
                    />
                  )}
                  <span
                    className="nmc-gps-beacon-core"
                    style={{
                      width: isFocused ? 13 : 9.5,
                      height: isFocused ? 13 : 9.5,
                      backgroundColor: color,
                      opacity: st === 'offline' ? 0.65 : 1,
                    }}
                  />
                </div>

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

        {/* Zoom Controls */}
        <div className="absolute top-3 right-3 z-30 flex flex-col bg-white/95 border border-[#E6EAF0] rounded-lg shadow-xs overflow-hidden">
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
        {focusedBattery && focusedStatus && (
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
                  <StatusBadge status={focusedStatus} />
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

        <div className="absolute bottom-3 right-3 z-20 px-2.5 py-1 rounded-md bg-white/95 border border-[#E6EAF0] text-[10.5px] text-[#536278] tabular-nums pointer-events-none hidden sm:block shadow-2xs">
          {filtered.length} packs · {formatDateTimeIST(lastUpdatedIso)}
        </div>
      </div>
    </section>
  );
}
