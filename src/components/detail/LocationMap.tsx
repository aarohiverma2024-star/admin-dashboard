import { useEffect, useRef, useState } from 'react';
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

      {/* Crisp Self-Contained Vector Street & Trip Route Map */}
      <div
        className={`relative rounded-lg overflow-hidden border border-[#E6EAF0] bg-[#EEF3F9] ${
          isFullscreen ? 'flex-1 min-h-[360px]' : 'h-[260px]'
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
            <rect width="800" height="360" fill="#F1F5FA" />
            <path d="M60,40 Q140,25 170,80 Q130,130 65,115 Z" fill="#E2F2E8" />
            <path d="M590,220 Q670,200 715,260 Q670,320 595,295 Z" fill="#E2F2E8" />
            <path d="M560,45 Q640,30 680,85 Q630,135 555,110 Z" fill="#DCEBFA" />

            <g stroke="#E3E9F2" strokeWidth="1.5" fill="none">
              <path d="M0,90 L800,98" />
              <path d="M0,185 L800,175" />
              <path d="M0,275 L800,285" />
              <path d="M160,0 L145,360" />
              <path d="M340,0 L360,360" />
              <path d="M520,0 L505,360" />
              <path d="M680,0 L695,360" />
            </g>

            <g stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" fill="none">
              <path d="M-10,295 C180,245 340,195 520,145 C640,115 720,80 810,55" />
              <path d="M190,-10 C260,110 350,200 490,370" />
            </g>
            <g stroke="#D5DFEC" strokeWidth="1.2" fill="none">
              <path d="M-10,295 C180,245 340,195 520,145 C640,115 720,80 810,55" />
              <path d="M190,-10 C260,110 350,200 490,370" />
            </g>

            {/* Last Trip Polyline */}
            <path
              d="M 210 240 Q 315 215 390 175 T 505 152"
              fill="none"
              stroke="#356AE6"
              strokeWidth="3.5"
              strokeDasharray="7 6"
              strokeLinecap="round"
            />

            {/* Trip Start Marker */}
            <circle cx="210" cy="240" r="6.5" fill="#FFFFFF" stroke="#10B981" strokeWidth="3" />

            {/* Accuracy Circle */}
            <circle
              cx="505"
              cy="152"
              r="42"
              fill="rgba(53, 106, 230, 0.12)"
              stroke="rgba(53, 106, 230, 0.45)"
              strokeWidth="1.5"
            />

            {/* Current / Last-Known Position Marker */}
            <circle cx="505" cy="152" r="8" fill={markerColor} stroke="#FFFFFF" strokeWidth="3" />
          </svg>

          {/* Clean Start / End Labels */}
          <div
            style={{ left: '26%', top: '74%' }}
            className="pointer-events-none absolute -translate-x-1/2 px-1.5 py-0.5 rounded bg-white/95 border border-[#E6EAF0] text-[10px] font-medium text-[#101B2D] shadow-xs"
          >
            Trip Start
          </div>
          <div
            style={{ left: '63%', top: '28%' }}
            className="pointer-events-none absolute -translate-x-1/2 px-2 py-0.5 rounded bg-[#101B2D] text-white font-mono text-[10px] font-medium shadow-sm"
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
