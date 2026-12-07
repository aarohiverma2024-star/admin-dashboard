import { useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, MapPin, Maximize2, Minimize2, Minus, Plus, Radio } from 'lucide-react';
import { BatteryPack } from '../../types/battery';
import { formatDateTimeIST } from '../../utils/formatters';

interface LocationMapProps {
  battery: BatteryPack;
}

export function LocationMap({ battery }: LocationMapProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const { location } = battery;

  // Project this specific battery's unique lastTripRoute coordinates into the 800x360 SVG canvas
  const projected = useMemo(() => {
    const pts = location.lastTripRoute.length >= 2
      ? location.lastTripRoute
      : [[location.lat - 0.006, location.lng - 0.008], [location.lat, location.lng]];

    let minLat = Infinity,
      maxLat = -Infinity,
      minLng = Infinity,
      maxLng = -Infinity;
    for (const [la, ln] of pts) {
      minLat = Math.min(minLat, la);
      maxLat = Math.max(maxLat, la);
      minLng = Math.min(minLng, ln);
      maxLng = Math.max(maxLng, ln);
    }
    const latSpan = Math.max(0.004, maxLat - minLat);
    const lngSpan = Math.max(0.004, maxLng - minLng);

    const svgPts = pts.map(([la, ln]) => {
      const x = 150 + ((ln - minLng) / lngSpan) * 500;
      const y = 285 - ((la - minLat) / latSpan) * 205;
      return { x: Math.round(x), y: Math.round(y) };
    });

    const pathD = svgPts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
      .join(' ');
    const start = svgPts[0];
    const end = svgPts[svgPts.length - 1];
    const accuracyRadius = Math.max(24, Math.min(56, Math.round(location.accuracyMeters * 1.6)));

    return { pathD, start, end, accuracyRadius };
  }, [location]);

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

  const markerColor = location.isLiveFix ? '#356AE6' : '#64748B';

  return (
    <div
      ref={wrapperRef}
      className={`nmc-panel rounded-xl p-4 space-y-3 ${
        isFullscreen ? 'fixed inset-0 z-[80] rounded-none bg-white flex flex-col' : ''
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <MapPin className="w-4 h-4 text-[#356AE6]" />
          <h4 className="text-[13.5px] font-semibold text-[#101B2D]">
            Location &amp; Last Trip Map
          </h4>
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
              location.isLiveFix
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {location.isLiveFix ? 'Last Fix (Prototype)' : 'Offline · Last Known'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-[#8492A6] tabular-nums hidden sm:inline mr-1">
            Last updated {formatDateTimeIST(location.lastGnssFixIso)}
          </span>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white hover:bg-[#F6F8FB] border border-[#E6EAF0] text-[11px] font-medium text-[#101B2D] cursor-pointer"
          >
            <Crosshair className="w-3 h-3" />
            Centre
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1 rounded bg-white hover:bg-[#F6F8FB] border border-[#E6EAF0] text-[#536278] cursor-pointer"
            title="Toggle fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Battery-Unique Projected Street & Trip Route Map */}
      <div
        className={`relative rounded-lg overflow-hidden border border-[#E6EAF0] bg-[#ECF1F8] ${
          isFullscreen ? 'flex-1 min-h-[360px]' : 'h-[265px]'
        }`}
      >
        <div
          className="absolute inset-0 transition-transform duration-200"
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
        >
          <svg
            viewBox="0 0 800 360"
            preserveAspectRatio="xMidYMid slice"
            className="w-full h-full"
          >
            <rect width="800" height="360" fill="#F3F6FA" />
            <g fill="#E9EFF6" stroke="#E0E8F2" strokeWidth="1">
              <rect x="48" y="34" width="76" height="42" rx="5" />
              <rect x="195" y="28" width="92" height="38" rx="5" />
              <rect x="370" y="36" width="84" height="44" rx="5" />
              <rect x="640" y="38" width="92" height="42" rx="5" />
              <rect x="60" y="138" width="82" height="48" rx="5" />
              <rect x="265" y="142" width="76" height="44" rx="5" />
              <rect x="435" y="136" width="88" height="46" rx="5" />
              <rect x="120" y="252" width="86" height="44" rx="5" />
              <rect x="385" y="248" width="92" height="48" rx="5" />
            </g>

            <path d="M55,210 Q115,195 140,240 Q105,280 55,268 Z" fill="#DCF2E4" />
            <path d="M585,220 Q670,200 715,260 Q670,320 595,295 Z" fill="#DCF2E4" />
            <path d="M555,40 Q630,24 670,82 Q620,130 550,106 Z" fill="#CEE4FA" />

            <g stroke="#FFFFFF" strokeWidth="2.4" fill="none">
              <path d="M0,92 L800,98" />
              <path d="M0,185 L800,178" />
              <path d="M0,275 L800,282" />
              <path d="M160,0 L148,360" />
              <path d="M340,0 L355,360" />
              <path d="M520,0 L508,360" />
              <path d="M685,0 L698,360" />
            </g>

            <g stroke="#D4DFEC" strokeWidth="8.5" strokeLinecap="round" fill="none">
              <path d="M-10,295 C180,245 340,195 520,145 C640,115 720,80 810,55" />
              <path d="M190,-10 C260,110 350,200 490,370" />
            </g>
            <g stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" fill="none">
              <path d="M-10,295 C180,245 340,195 520,145 C640,115 720,80 810,55" />
              <path d="M190,-10 C260,110 350,200 490,370" />
            </g>

            {/* Unique Battery Trip Route Polyline */}
            <path
              d={projected.pathD}
              fill="none"
              stroke="#356AE6"
              strokeWidth="3.5"
              strokeDasharray="7 6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-route-flow"
            />

            {/* Trip Start Marker */}
            <circle
              cx={projected.start.x}
              cy={projected.start.y}
              r="6.5"
              fill="#FFFFFF"
              stroke="#10B981"
              strokeWidth="3"
            />

            {/* Battery-Specific GPS Accuracy Circle */}
            <circle
              cx={projected.end.x}
              cy={projected.end.y}
              r={projected.accuracyRadius}
              fill="rgba(53, 106, 230, 0.12)"
              stroke="rgba(53, 106, 230, 0.48)"
              strokeWidth="1.5"
            />

            {/* Current / Last-Known Position Marker */}
            <circle
              cx={projected.end.x}
              cy={projected.end.y}
              r="8"
              fill={markerColor}
              stroke="#FFFFFF"
              strokeWidth="3"
            />
          </svg>

          {/* Dynamic Start & End Labels */}
          <div
            style={{
              left: `${(projected.start.x / 800) * 100}%`,
              top: `${((projected.start.y + 18) / 360) * 100}%`,
            }}
            className="pointer-events-none absolute -translate-x-1/2 px-1.5 py-0.5 rounded bg-white/95 border border-[#E6EAF0] text-[10px] font-medium text-[#101B2D] shadow-xs whitespace-nowrap"
          >
            Trip Start
          </div>
          <div
            style={{
              left: `${(projected.end.x / 800) * 100}%`,
              top: `${Math.max(10, ((projected.end.y - 26) / 360) * 100)}%`,
            }}
            className="pointer-events-none absolute -translate-x-1/2 px-2 py-0.5 rounded bg-[#101B2D] text-white font-mono text-[10px] font-medium shadow-sm whitespace-nowrap"
          >
            {battery.id} · {location.hubName}
          </div>
        </div>

        {/* Zoom Controls */}
        <div className="absolute top-2.5 right-2.5 z-10 flex flex-col bg-white border border-[#E6EAF0] rounded-lg shadow-xs overflow-hidden">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
            className="p-1.5 text-[#101B2D] hover:bg-[#F6F8FB] border-b border-[#EFF2F7] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.25).toFixed(2))))}
            className="p-1.5 text-[#101B2D] hover:bg-[#F6F8FB] cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Metadata */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        <div className="p-2.5 rounded-lg bg-[#F6F8FB] border border-[#EFF2F7]">
          <div className="text-[10.5px] text-[#8492A6]">Last Known Location</div>
          <div className="font-semibold text-[#101B2D] mt-0.5">{location.hubName}</div>
          <div className="text-[11px] text-[#536278]">{location.city}</div>
        </div>

        <div className="p-2.5 rounded-lg bg-[#F6F8FB] border border-[#EFF2F7]">
          <div className="flex items-center gap-1 text-[10.5px] text-[#8492A6]">
            <Crosshair className="w-3 h-3" />
            <span>GPS Coordinates (Illustrative)</span>
          </div>
          <div className="font-mono font-medium text-[#101B2D] mt-0.5 tabular-nums">
            {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
          </div>
          <div className="text-[11px] text-[#536278] tabular-nums">
            Accuracy circle: ±{location.accuracyMeters} m
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-[#F6F8FB] border border-[#EFF2F7]">
          <div className="flex items-center gap-1 text-[10.5px] text-[#8492A6]">
            <Radio className="w-3 h-3" />
            <span>Last GNSS Fix (IST)</span>
          </div>
          <div className="font-semibold text-[#101B2D] mt-0.5 tabular-nums">
            {formatDateTimeIST(location.lastGnssFixIso)}
          </div>
          <div className="text-[11px] text-[#536278]">Reported every 1 min while awake</div>
        </div>
      </div>
    </div>
  );
}
