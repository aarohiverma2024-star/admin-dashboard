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

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);

    // Last trip route polyline + Start/End markers
    if (location.lastTripRoute.length > 1) {
      L.polyline(location.lastTripRoute, {
        color: '#356AE6',
        weight: 3.5,
        opacity: 0.8,
        dashArray: '6, 6',
      }).addTo(map);

      const startPt = location.lastTripRoute[0];
      L.circleMarker(startPt, {
        radius: 6,
        color: '#10B981',
        fillColor: '#FFFFFF',
        fillOpacity: 1,
        weight: 3,
      })
        .bindPopup(`<strong>Trip Start (Illustrative)</strong><br/>${battery.id}`)
        .addTo(map);
    }

    // GPS Accuracy circle
    L.circle([location.lat, location.lng], {
      radius: location.accuracyMeters,
      color: '#356AE6',
      fillColor: '#356AE6',
      fillOpacity: 0.14,
      weight: 1.5,
    }).addTo(map);

    // Trip End / Last-Known Position marker
    const markerColor = location.isLiveFix ? '#356AE6' : '#64748B';
    const marker = L.circleMarker([location.lat, location.lng], {
      radius: 8,
      color: '#FFFFFF',
      fillColor: markerColor,
      fillOpacity: 1,
      weight: 3,
    }).addTo(map);

    marker.bindPopup(
      `<div style="font-size:12px;line-height:1.45">
        <strong>${battery.id}</strong> · Trip End / ${location.isLiveFix ? 'Last Fix (Illustrative)' : 'Offline Last Known'}<br/>
        ${location.hubName}, ${location.city}<br/>
        <span style="color:#64748B">Accuracy: ±${location.accuracyMeters} m</span>
      </div>`
    );

    if (location.lastTripRoute.length > 1) {
      const bounds = L.latLngBounds(location.lastTripRoute);
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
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
      className={`bg-white border border-[#E4E9F1] rounded-xl p-4 space-y-3 ${
        isFullscreen ? 'fixed inset-0 z-[80] rounded-none flex flex-col' : ''
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <MapPin className="w-4 h-4 text-[#356AE6]" />
          <h4 className="text-sm font-semibold text-[#101B2D]">
            Location &amp; Last Trip Map
          </h4>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
              location.isLiveFix
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-slate-200 text-slate-700'
            }`}
          >
            {location.isLiveFix ? 'Last Fix (Illustrative)' : 'Offline · Last Known'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCenterOnBattery}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#E4E9F1] bg-white hover:bg-slate-50 text-[11px] font-medium text-[#101B2D] cursor-pointer"
          >
            <Crosshair className="w-3 h-3" />
            Centre
          </button>
          <button
            type="button"
            onClick={handleFitRoute}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#E4E9F1] bg-white hover:bg-slate-50 text-[11px] font-medium text-[#101B2D] cursor-pointer"
          >
            <Route className="w-3 h-3" />
            Route
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1 rounded-md border border-[#E4E9F1] bg-white hover:bg-slate-50 text-[#5B6B82] cursor-pointer"
            title="Toggle fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Interactive Leaflet Map */}
      <div
        className={`relative rounded-lg overflow-hidden border border-[#E4E9F1] bg-slate-100 ${
          isFullscreen ? 'flex-1 min-h-[340px]' : 'h-[260px]'
        }`}
      >
        <div ref={mapContainerRef} className="w-full h-full" />
      </div>

      {/* Legend + Metadata */}
      <div className="flex items-center justify-between flex-wrap gap-2 text-[11px] text-[#5B6B82]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full border-2 border-[#10B981] bg-white" />
            Trip Start
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#356AE6]" />
            Trip End / Last Known
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#356AE6]/20 border border-[#356AE6]" />
            Accuracy (±{location.accuracyMeters} m)
          </span>
        </div>
        <span className="text-[#8795A8] tabular-nums">
          Last updated: {formatDateTimeIST(location.lastGnssFixIso)}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
          <div className="text-[11px] text-[#8795A8]">Last Known Location</div>
          <div className="font-semibold text-[#101B2D] mt-0.5">{location.hubName}</div>
          <div className="text-[11px] text-[#5B6B82]">{location.city}</div>
        </div>

        <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
          <div className="flex items-center gap-1 text-[11px] text-[#8795A8]">
            <Crosshair className="w-3 h-3" />
            <span>GPS Coordinates (Illustrative)</span>
          </div>
          <div className="font-mono font-medium text-[#101B2D] mt-0.5 tabular-nums">
            {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
          </div>
          <div className="text-[11px] text-[#5B6B82] tabular-nums">
            Accuracy circle: ±{location.accuracyMeters} m
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
          <div className="flex items-center gap-1 text-[11px] text-[#8795A8]">
            <Radio className="w-3 h-3" />
            <span>Last GNSS Fix (IST)</span>
          </div>
          <div className="font-semibold text-[#101B2D] mt-0.5 tabular-nums">
            {formatDateTimeIST(location.lastGnssFixIso)}
          </div>
          <div className="text-[11px] text-[#5B6B82]">Reported every 1 min while awake</div>
        </div>
      </div>
    </div>
  );
}
