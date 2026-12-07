import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Crosshair, MapPin, Maximize2, Minimize2, Radio, Route } from 'lucide-react';
import { BatteryPack } from '../../types/battery';
import { formatDateTimeIST } from '../../utils/formatters';

interface LocationMapProps {
  battery: BatteryPack;
}

export function LocationMap({ battery }: LocationMapProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const { location } = battery;

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(container, {
      center: [location.lat, location.lng],
      zoom: 14,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    const primary = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 19,
      }
    );

    let fallbackAdded = false;
    primary.on('tileerror', () => {
      if (!fallbackAdded) {
        fallbackAdded = true;
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map);
      }
    });
    primary.addTo(map);

    if (location.lastTripRoute.length > 1) {
      L.polyline(location.lastTripRoute, {
        color: '#3B82F6',
        weight: 3.5,
        opacity: 0.85,
        dashArray: '6, 6',
      }).addTo(map);

      const startPt = location.lastTripRoute[0];
      L.circleMarker(startPt, {
        radius: 6,
        color: '#10B981',
        fillColor: '#0B1220',
        fillOpacity: 1,
        weight: 3,
      })
        .bindPopup(`<strong>Trip Start (Illustrative)</strong><br/>${battery.id}`)
        .addTo(map);
    }

    L.circle([location.lat, location.lng], {
      radius: Math.max(40, location.accuracyMeters * 2),
      color: '#3B82F6',
      fillColor: '#3B82F6',
      fillOpacity: 0.16,
      weight: 1.5,
    }).addTo(map);

    const color = location.isLiveFix ? '#3B82F6' : '#64748B';
    const beacon = L.divIcon({
      className: '',
      iconSize: [20, 20],
      iconAnchor: [10, 10],
      html: `<div class="nmc-gps-beacon" style="width:20px;height:20px;color:${color}">
        ${location.isLiveFix ? `<span class="nmc-gps-beacon-ring" style="background:${color};opacity:0.45"></span>` : ''}
        <span class="nmc-gps-beacon-core" style="width:12px;height:12px;background:${color}"></span>
      </div>`,
    });

    L.marker([location.lat, location.lng], { icon: beacon })
      .bindPopup(
        `<div style="font-size:12px;line-height:1.45">
          <strong>${battery.id}</strong> · ${location.isLiveFix ? 'Last Fix (Illustrative)' : 'Offline · Last Known'}<br/>
          ${location.hubName}, ${location.city}<br/>
          <span style="color:#94A3B8">Accuracy: ±${location.accuracyMeters} m</span>
        </div>`
      )
      .addTo(map);

    if (location.lastTripRoute.length > 1) {
      map.fitBounds(L.latLngBounds(location.lastTripRoute), { padding: [36, 36], maxZoom: 15 });
    }

    const timer = window.setTimeout(() => map.invalidateSize(), 150);
    mapInstanceRef.current = map;

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [battery.id, location]);

  const handleCenterOnBattery = () => {
    mapInstanceRef.current?.flyTo([location.lat, location.lng], 15, { duration: 0.55 });
  };

  const handleFitRoute = () => {
    if (!mapInstanceRef.current || location.lastTripRoute.length < 2) return;
    mapInstanceRef.current.fitBounds(L.latLngBounds(location.lastTripRoute), {
      padding: [36, 36],
      maxZoom: 15,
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
      window.setTimeout(() => mapInstanceRef.current?.invalidateSize(), 120);
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  return (
    <div
      ref={wrapperRef}
      className={`nmc-panel rounded-xl p-4 space-y-3 ${
        isFullscreen ? 'fixed inset-0 z-[80] rounded-none bg-[#080B12] flex flex-col' : ''
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <MapPin className="w-4 h-4 text-[#60A5FA]" />
          <h4 className="text-[13px] font-semibold text-white">Location &amp; Last Trip Map</h4>
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
              location.isLiveFix
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'bg-slate-700/60 text-slate-300'
            }`}
          >
            {location.isLiveFix ? 'Last Fix (Illustrative)' : 'Offline · Last Known'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCenterOnBattery}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[11px] font-medium text-slate-200 cursor-pointer"
          >
            <Crosshair className="w-3 h-3" />
            Centre
          </button>
          <button
            type="button"
            onClick={handleFitRoute}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[11px] font-medium text-slate-200 cursor-pointer"
          >
            <Route className="w-3 h-3" />
            Route
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1 rounded bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-slate-300 cursor-pointer"
            title="Toggle fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      <div
        className={`relative rounded-lg overflow-hidden border border-white/[0.08] bg-[#0A0F1A] ${
          isFullscreen ? 'flex-1 min-h-[360px]' : 'h-[270px]'
        }`}
      >
        <div ref={mapContainerRef} className="w-full h-full" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/[0.06]">
          <div className="text-[10.5px] text-slate-500">Last Known Location</div>
          <div className="font-semibold text-white mt-0.5">{location.hubName}</div>
          <div className="text-[11px] text-slate-400">{location.city}</div>
        </div>

        <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/[0.06]">
          <div className="flex items-center gap-1 text-[10.5px] text-slate-500">
            <Crosshair className="w-3 h-3" />
            <span>GPS Coordinates (Illustrative)</span>
          </div>
          <div className="font-mono font-medium text-white mt-0.5 tabular-nums">
            {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
          </div>
          <div className="text-[11px] text-slate-400 tabular-nums">
            Accuracy circle: ±{location.accuracyMeters} m
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/[0.06]">
          <div className="flex items-center gap-1 text-[10.5px] text-slate-500">
            <Radio className="w-3 h-3" />
            <span>Last GNSS Fix (IST)</span>
          </div>
          <div className="font-semibold text-white mt-0.5 tabular-nums">
            {formatDateTimeIST(location.lastGnssFixIso)}
          </div>
          <div className="text-[11px] text-slate-400">Reported every 1 min while awake</div>
        </div>
      </div>
    </div>
  );
}
