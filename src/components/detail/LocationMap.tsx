import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Crosshair, MapPin, Radio } from 'lucide-react';
import { BatteryPack } from '../../types/battery';
import { formatDateTimeIST } from '../../utils/formatters';

interface LocationMapProps {
  battery: BatteryPack;
}

export function LocationMap({ battery }: LocationMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  const { location } = battery;

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    // Clean up any previous map instance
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

    // Last trip polyline
    if (location.lastTripRoute.length > 1) {
      L.polyline(location.lastTripRoute, {
        color: '#356AE6',
        weight: 3.5,
        opacity: 0.75,
        dashArray: '6, 6',
      }).addTo(map);

      // Start point dot
      const startPt = location.lastTripRoute[0];
      L.circleMarker(startPt, {
        radius: 5,
        color: '#172338',
        fillColor: '#FFFFFF',
        fillOpacity: 1,
        weight: 2,
      })
        .bindPopup(`<strong>Trip Start (Illustrative)</strong><br/>${battery.id}`)
        .addTo(map);
    }

    // Accuracy circle
    L.circle([location.lat, location.lng], {
      radius: location.accuracyMeters,
      color: '#356AE6',
      fillColor: '#356AE6',
      fillOpacity: 0.14,
      weight: 1.5,
    }).addTo(map);

    // Current / Last-known position marker
    const markerColor = location.isLiveFix ? '#356AE6' : '#64748B';
    const marker = L.circleMarker([location.lat, location.lng], {
      radius: 8,
      color: '#FFFFFF',
      fillColor: markerColor,
      fillOpacity: 1,
      weight: 3,
    }).addTo(map);

    marker.bindPopup(
      `<div style="font-size:12px;line-height:1.4">
        <strong>${battery.id}</strong> (${location.isLiveFix ? 'Last Known — Illustrative' : 'Offline — Last Known'})<br/>
        ${location.hubName}, ${location.city}<br/>
        <span style="color:#64748B">Accuracy: ±${location.accuracyMeters} m</span>
      </div>`
    );

    // Fit bounds nicely if route exists
    if (location.lastTripRoute.length > 1) {
      const bounds = L.latLngBounds(location.lastTripRoute);
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
    }

    // Ensure tiles size correctly inside drawer transition
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    mapInstanceRef.current = map;

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [battery.id, location]);

  return (
    <div className="bg-white border border-[#E4E9F1] rounded-xl p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#356AE6]" />
          <h4 className="text-sm font-semibold text-[#172338]">
            Location &amp; Last Trip Map
          </h4>
          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[#5B6B82] text-[10px] font-medium">
            {location.isLiveFix ? 'Last Known (Illustrative)' : 'Offline · Last Known'}
          </span>
        </div>
        <span className="text-[11px] text-[#8795A8] tabular-nums">
          Last updated: {formatDateTimeIST(location.lastGnssFixIso)}
        </span>
      </div>

      {/* Interactive Leaflet Map */}
      <div className="relative rounded-lg overflow-hidden border border-[#E4E9F1] h-[250px] bg-slate-100">
        <div ref={mapContainerRef} className="w-full h-full" />
      </div>

      {/* Location Metadata */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
          <div className="text-[11px] text-[#8795A8]">Last Known Location</div>
          <div className="font-semibold text-[#172338] mt-0.5">{location.hubName}</div>
          <div className="text-[11px] text-[#5B6B82]">{location.city}</div>
        </div>

        <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#EEF2F7]">
          <div className="flex items-center gap-1 text-[11px] text-[#8795A8]">
            <Crosshair className="w-3 h-3" />
            <span>GPS Coordinates &amp; Accuracy</span>
          </div>
          <div className="font-mono font-medium text-[#172338] mt-0.5 tabular-nums">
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
          <div className="font-semibold text-[#172338] mt-0.5 tabular-nums">
            {formatDateTimeIST(location.lastGnssFixIso)}
          </div>
          <div className="text-[11px] text-[#5B6B82]">
            Reported every 1 min while awake
          </div>
        </div>
      </div>
    </div>
  );
}
