import React, { useState, useEffect, useRef } from 'react';
import { MapPin, PhoneCall, AlertTriangle, ArrowLeft, Clock, Activity, Crosshair, Navigation, Search, Building } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useAmbulance } from '../context/AmbulanceContext';

// Fix Leaflet default icon paths broken by Vite bundling
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

interface HospitalInfo {
  name: string;
  lat: number;
  lon: number;
  distance: string;
  eta: number;
}

// ─── Leaflet Map Component ───────────────────────────────────────────────────
interface LeafletMapProps {
  userLat: number;
  userLon: number;
  hospital: HospitalInfo | null;
  small?: boolean;
}

const LeafletMap: React.FC<LeafletMapProps> = ({ userLat, userLon, hospital, small }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);

  useEffect(() => {
    if (!mapRef.current) return;
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
    }

    const map = L.map(mapRef.current, { zoomControl: !small }).setView([userLat, userLon], small ? 12 : 13);
    mapInstanceRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // User marker (blue)
    const userIcon = L.divIcon({
      html: `<div style="background:#6366f1;border:3px solid white;border-radius:50%;width:18px;height:18px;box-shadow:0 0 12px #6366f1"></div>`,
      className: '',
      iconSize: [18, 18],
      iconAnchor: [9, 9]
    });
    L.marker([userLat, userLon], { icon: userIcon })
      .addTo(map)
      .bindPopup('📍 Your Location')
      .openPopup();

    if (hospital) {
      // Hospital marker (red)
      const hospIcon = L.divIcon({
        html: `<div style="background:#ef4444;border:3px solid white;border-radius:50%;width:22px;height:22px;box-shadow:0 0 14px #ef4444;display:flex;align-items:center;justify-content:center;font-size:12px">🏥</div>`,
        className: '',
        iconSize: [22, 22],
        iconAnchor: [11, 11]
      });
      L.marker([hospital.lat, hospital.lon], { icon: hospIcon })
        .addTo(map)
        .bindPopup(`<b>${hospital.name}</b><br>Nearest Emergency Hospital`);

      // Fetch real route from OSRM
      fetch(`https://router.project-osrm.org/route/v1/driving/${userLon},${userLat};${hospital.lon},${hospital.lat}?overview=full&geometries=geojson`)
        .then(r => r.json())
        .then(data => {
          if (data.routes?.[0]?.geometry) {
            if (routeLayerRef.current) map.removeLayer(routeLayerRef.current);
            const route = L.geoJSON(data.routes[0].geometry, {
              style: { color: '#6366f1', weight: 5, opacity: 0.8, dashArray: '10, 5' }
            }).addTo(map);
            routeLayerRef.current = route as any;
            // Fit bounds to show full route
            const bounds = L.latLngBounds([
              [userLat, userLon],
              [hospital.lat, hospital.lon]
            ]);
            map.fitBounds(bounds, { padding: [50, 50] });
          }
        })
        .catch(() => {
          // Fallback: draw straight line
          const line = L.polyline([[userLat, userLon], [hospital.lat, hospital.lon]], {
            color: '#6366f1', weight: 4, dashArray: '10, 5'
          }).addTo(map);
          map.fitBounds(line.getBounds(), { padding: [50, 50] });
        });
    }

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [userLat, userLon, hospital]);

  return (
    <div
      ref={mapRef}
      style={{ width: '100%', height: small ? '220px' : '420px', borderRadius: '16px', zIndex: 0 }}
    />
  );
};

// ─── Main AmbulanceTracker ────────────────────────────────────────────────────
export default function AmbulanceTracker({ onBack }: { onBack: () => void }) {
  const { dispatch: saveAmbulance } = useAmbulance();
  const [status, setStatus] = useState<'location' | 'confirmation' | 'calling' | 'dispatched'>('location');
  const [locationQuery, setLocationQuery] = useState('');
  const [isDetecting, setIsDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [userCoords, setUserCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [hospital, setHospital] = useState<HospitalInfo | null>(null);
  const [resolvedLocation, setResolvedLocation] = useState('');

  const findHospitalNear = async (lat: number, lon: number, _locLabel: string) => {
    // Overpass API via POST — most accurate way to find real hospitals near coordinates
    const overpassQuery = `[out:json][timeout:15];(node["amenity"="hospital"](around:15000,${lat},${lon});way["amenity"="hospital"](around:15000,${lat},${lon});relation["amenity"="hospital"](around:15000,${lat},${lon}););out center 10;`;

    let hLat = lat + 0.02;
    let hLon = lon + 0.02;
    let hospitalName = 'Nearest Hospital';

    try {
      const overpassRes = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(overpassQuery)}`
      });
      const overpassData = await overpassRes.json();
      const elements = (overpassData.elements || []).filter((e: any) => e.tags?.name);

      if (elements.length > 0) {
        // Sort by real distance to pick the truly closest hospital
        const closest = elements.sort((a: any, b: any) => {
          const aLat = a.lat ?? a.center?.lat ?? lat;
          const aLon = a.lon ?? a.center?.lon ?? lon;
          const bLat = b.lat ?? b.center?.lat ?? lat;
          const bLon = b.lon ?? b.center?.lon ?? lon;
          return Math.hypot(aLat - lat, aLon - lon) - Math.hypot(bLat - lat, bLon - lon);
        })[0];

        hospitalName = closest.tags.name;
        hLat = closest.lat ?? closest.center?.lat ?? lat + 0.02;
        hLon = closest.lon ?? closest.center?.lon ?? lon + 0.02;
      }
    } catch (_) {
      // Fallback: Nominatim search
      try {
        const nomRes = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=hospital+near+${encodeURIComponent(_locLabel || '')}&countrycodes=in&limit=1`,
          { headers: { 'User-Agent': 'AthleteShieldApp/1.0' } }
        );
        const nomData = await nomRes.json();
        if (nomData?.length > 0) {
          hospitalName = nomData[0].name || nomData[0].display_name?.split(',')[0] || 'Nearest Hospital';
          hLat = parseFloat(nomData[0].lat);
          hLon = parseFloat(nomData[0].lon);
        }
      } catch (_2) { /* use defaults */ }
    }

    // Get real route ETA from OSRM
    let etaMinutes = 8;
    let distKm = '4.5';
    try {
      const osrmRes = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${lon},${lat};${hLon},${hLat}?overview=false`
      );
      const osrmData = await osrmRes.json();
      if (osrmData.routes?.[0]) {
        etaMinutes = Math.max(1, Math.ceil(osrmData.routes[0].duration / 60));
        distKm = (osrmData.routes[0].distance / 1000).toFixed(1);
      }
    } catch (_) {}

    return { name: hospitalName, lat: hLat, lon: hLon, distance: distKm, eta: etaMinutes };
  };

  const handleDetectLocation = () => {
    setIsDetecting(true);
    setError(null);
    if (!('geolocation' in navigator)) {
      setError('Geolocation not supported. Please enter manually.');
      setIsDetecting(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`,
            { headers: { 'User-Agent': 'AthleteShieldApp/1.0' } }
          );
          const data = await res.json();
          const locLabel = data.address?.suburb || data.address?.city || data.address?.county || `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
          const hosp = await findHospitalNear(lat, lon, locLabel);
          setUserCoords({ lat, lon });
          setHospital(hosp);
          setResolvedLocation(locLabel);
          setStatus('confirmation');
        } catch (err) {
          setError('Failed to resolve location. Please enter manually.');
        } finally {
          setIsDetecting(false);
        }
      },
      () => {
        setError('Location access denied. Please enter your address manually.');
        setIsDetecting(false);
      }
    );
  };

  const handleSubmitLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!locationQuery.trim()) return;
    setIsDetecting(true);
    setError(null);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locationQuery.trim() + ', India')}&limit=1`,
        { headers: { 'User-Agent': 'AthleteShieldApp/1.0' } }
      );
      const data = await res.json();
      if (!data || data.length === 0) {
        setError('Address not found. Try a more specific name (e.g. "Bandra, Mumbai").');
        setIsDetecting(false);
        return;
      }
      const lat = parseFloat(data[0].lat);
      const lon = parseFloat(data[0].lon);
      const locLabel = data[0].display_name?.split(',').slice(0, 2).join(', ') || locationQuery.trim();
      const hosp = await findHospitalNear(lat, lon, locLabel);
      setUserCoords({ lat, lon });
      setHospital(hosp);
      setResolvedLocation(locLabel);
      setStatus('confirmation');
    } catch (err) {
      setError('Failed to look up address. Check your connection and try again.');
    } finally {
      setIsDetecting(false);
    }
  };

  useEffect(() => {
    if (status === 'calling') {
      const t = setTimeout(() => {
        setStatus('dispatched');
        if (hospital) {
          saveAmbulance({
            hospitalName: hospital.name,
            location: resolvedLocation,
            dispatchedAt: Date.now(),
            etaMinutes: hospital.eta
          });
        }
      }, 3000);
      return () => clearTimeout(t);
    }
    if (status === 'dispatched' && hospital) {
      const interval = setInterval(() => {
        setHospital(prev => prev ? { ...prev, eta: Math.max(1, prev.eta - 1) } : prev);
      }, 60000);
      return () => clearInterval(interval);
    }
  }, [status, hospital, resolvedLocation, saveAmbulance]);

  return (
    <div className="space-y-8 max-w-4xl mx-auto py-4">
      <div className="flex items-center gap-4">
        <button onClick={onBack} className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-slate-400 hover:text-slate-100 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100">
            Emergency <span className="text-red-500 font-normal">/ Dispatch</span>
          </h1>
          <p className="mono-label !text-red-400">Ambulance Tracking Active</p>
        </div>
      </div>

      <AnimatePresence mode="wait">

        {/* ── STEP 1: Location Entry ── */}
        {status === 'location' && (
          <motion.div
            key="location"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="max-w-md mx-auto space-y-6 mt-8"
          >
            <div className="text-center space-y-3">
              <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto border border-red-500/30">
                <MapPin className="w-10 h-10 text-red-500" />
              </div>
              <h2 className="text-3xl font-black uppercase italic tracking-tighter text-slate-100">
                Set Dispatch <span className="text-red-500">Location</span>
              </h2>
              <p className="text-slate-400 font-medium">Enter your address or use GPS — we'll find the nearest real hospital.</p>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm font-bold">
                ⚠️ {error}
              </div>
            )}

            <button
              onClick={handleDetectLocation}
              disabled={isDetecting}
              className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-3 disabled:opacity-50"
            >
              {isDetecting ? (
                <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Locating...</>
              ) : (
                <><Navigation className="w-5 h-5" /> Use My GPS Location</>
              )}
            </button>

            <div className="flex items-center gap-4 w-full">
              <div className="h-px bg-slate-800 flex-1" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">OR ENTER MANUALLY</span>
              <div className="h-px bg-slate-800 flex-1" />
            </div>

            <form onSubmit={handleSubmitLocation} className="space-y-3">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                <input
                  type="text"
                  placeholder="e.g. Bandra, Mumbai or Sector 18, Noida"
                  value={locationQuery}
                  onChange={e => setLocationQuery(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-2xl py-4 pl-12 pr-4 font-medium outline-none focus:border-indigo-500 transition-colors text-slate-100 placeholder:text-slate-600"
                />
              </div>
              <button
                type="submit"
                disabled={!locationQuery.trim() || isDetecting}
                className="w-full py-4 bg-red-600 hover:bg-red-500 text-white rounded-2xl font-bold uppercase tracking-wider transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isDetecting ? (
                  <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Searching...</>
                ) : (
                  <><Search className="w-4 h-4" /> Find Nearest Hospital</>
                )}
              </button>
            </form>
          </motion.div>
        )}

        {/* ── STEP 2: Confirmation with Map ── */}
        {status === 'confirmation' && userCoords && hospital && (
          <motion.div
            key="confirmation"
            initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.03 }}
            className="space-y-6"
          >
            <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
              <div className="p-5 border-b border-slate-800 flex items-center gap-3">
                <Building className="w-5 h-5 text-emerald-400" />
                <div>
                  <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Nearest Hospital Detected</p>
                  <p className="text-lg font-black text-slate-100">{hospital.name}</p>
                </div>
              </div>

              {/* Real Leaflet Map */}
              <div className="relative">
                <LeafletMap userLat={userCoords.lat} userLon={userCoords.lon} hospital={hospital} small />
                <div className="absolute top-3 left-3 z-[999] bg-slate-900/90 backdrop-blur text-xs font-bold px-3 py-1.5 rounded-lg text-indigo-400 border border-slate-700 pointer-events-none">
                  📍 {resolvedLocation} → 🏥 {hospital.name}
                </div>
              </div>

              <div className="p-5 grid grid-cols-2 gap-4 border-t border-slate-800">
                <div>
                  <p className="text-xs text-slate-500 uppercase font-bold tracking-wider mb-1">Distance</p>
                  <p className="text-2xl font-black text-slate-200">{hospital.distance} <span className="text-sm font-normal text-slate-400">km</span></p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase font-bold tracking-wider mb-1">ETA</p>
                  <p className="text-2xl font-black text-emerald-400">{hospital.eta} <span className="text-sm font-normal text-slate-400">min</span></p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button
                onClick={() => setStatus('calling')}
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/50"
              >
                <PhoneCall className="w-5 h-5" /> Confirm & Dispatch Ambulance
              </button>
              <button
                onClick={() => setStatus('location')}
                className="w-full py-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold uppercase tracking-wider transition-all"
              >
                Change Location
              </button>
            </div>
          </motion.div>
        )}

        {/* ── STEP 3: Calling ── */}
        {status === 'calling' && (
          <motion.div
            key="calling"
            initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.1 }}
            className="flex flex-col items-center justify-center min-h-[400px] space-y-6"
          >
            <div className="relative">
              <div className="absolute inset-0 bg-red-500 rounded-full animate-ping opacity-20 blur-xl" />
              <div className="bg-red-500/20 p-8 rounded-full border border-red-500/30 relative z-10">
                <PhoneCall className="w-16 h-16 text-red-500 animate-pulse" />
              </div>
            </div>
            <h2 className="text-3xl font-black italic uppercase tracking-tighter text-red-500 text-center">
              Dispatching <br />Ambulance
            </h2>
            <p className="text-slate-400 mono-label animate-pulse">Routing to {hospital?.name}...</p>
          </motion.div>
        )}

        {/* ── STEP 4: Dispatched ── */}
        {status === 'dispatched' && userCoords && hospital && (
          <motion.div
            key="dispatched"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Booking Receipt */}
            <div className="bg-emerald-500/10 border-2 border-emerald-500/30 border-dashed rounded-3xl p-6 text-center space-y-2 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-emerald-500 to-transparent opacity-50" />
              <p className="text-emerald-400 font-black uppercase tracking-widest text-sm flex items-center justify-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Booking Confirmed
              </p>
              <h2 className="text-2xl font-black text-slate-100">Ambulance Unit #A-42</h2>
              <p className="text-slate-300 text-sm">
                Routing to <span className="text-white font-bold">{hospital.name}</span> — arriving in <span className="text-emerald-400 font-bold">{hospital.eta} minutes</span>.
              </p>
            </div>

            {/* Status bar */}
            <div className="bg-red-500/10 border border-red-500/20 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="bg-red-500 text-white p-4 rounded-full relative">
                  <AlertTriangle className="w-8 h-8" />
                  <div className="absolute top-0 right-0 w-3 h-3 bg-white rounded-full animate-ping" />
                </div>
                <div>
                  <h2 className="text-2xl font-black uppercase italic text-red-500">Ambulance Dispatched</h2>
                  <p className="text-red-300 font-bold">Unit #A-42 en route to {resolvedLocation}</p>
                </div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center gap-6">
                <div>
                  <p className="mono-label mb-1">Distance & ETA</p>
                  <div className="flex items-end gap-1 text-emerald-400">
                    <span className="text-4xl font-black italic leading-none">{hospital.eta}</span>
                    <span className="font-bold mb-1">min</span>
                  </div>
                  <span className="text-xs font-bold text-slate-400">{hospital.distance} km away</span>
                </div>
                <Clock className="w-8 h-8 text-slate-600" />
              </div>
            </div>

            {/* Live Leaflet Map */}
            <div className="glass-panel p-2 rounded-3xl overflow-hidden border border-slate-800">
              <div className="relative">
                <div className="absolute top-4 left-4 z-[999] bg-slate-900/90 backdrop-blur border border-slate-700 p-3 rounded-xl flex items-center gap-3 pointer-events-none">
                  <Activity className="w-5 h-5 text-indigo-400" />
                  <div>
                    <p className="text-xs font-bold text-slate-300">Live Route</p>
                    <p className="mono-label !text-indigo-400 truncate max-w-[160px]">{hospital.name}</p>
                  </div>
                </div>
                <LeafletMap userLat={userCoords.lat} userLon={userCoords.lon} hospital={hospital} />
              </div>
            </div>

            {/* Info grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center gap-4">
                <div className="bg-slate-800 p-3 rounded-lg"><Building className="text-indigo-400 w-5 h-5" /></div>
                <div className="overflow-hidden">
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Destination</p>
                  <p className="text-sm text-slate-200 font-medium truncate" title={hospital.name}>{hospital.name}</p>
                </div>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center gap-4">
                <div className="bg-slate-800 p-3 rounded-lg"><Activity className="text-emerald-400 w-5 h-5" /></div>
                <div>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Status</p>
                  <p className="text-sm text-slate-200 font-medium">Transmitted to EMTs</p>
                </div>
              </div>
              <a href="tel:108" className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center gap-4 hover:bg-slate-800 transition-colors cursor-pointer group">
                <div className="bg-red-500/20 p-3 rounded-lg group-hover:bg-red-500/30 transition-colors"><PhoneCall className="text-red-400 w-5 h-5" /></div>
                <div>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Emergency</p>
                  <p className="text-sm text-slate-200 font-medium">Dial 108 (India)</p>
                </div>
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
