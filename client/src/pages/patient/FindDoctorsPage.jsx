import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { GoogleMap, useJsApiLoader, Marker, InfoWindow } from '@react-google-maps/api';
import { MapPin, Navigation, Stethoscope } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';
import PageHeader from '../../components/PageHeader';

const SPECIALTIES = ['General Physician', 'Pediatrics', 'Gynecology', 'Cardiology', 'Dermatology', 'Orthopedics'];
const RADII = [5, 10, 25];
const DEFAULT_CENTER = { lat: 12.7409, lng: 77.0 }; // rural Karnataka fallback

export default function FindDoctorsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [specialty, setSpecialty] = useState('');
  const [radius, setRadius] = useState('');
  const [location, setLocation] = useState(null);
  const [active, setActive] = useState(null);

  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: import.meta.env.REACT_APP_GOOGLE_MAPS_API_KEY || '',
  });

  const fetchDoctors = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (specialty) params.specialty = specialty;
      if (location) {
        params.lat = location.lat;
        params.lng = location.lng;
        if (radius) params.radius = radius;
      }
      const { data } = await api.get('/doctors', { params });
      setDoctors(data.doctors);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [specialty, radius, location]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  function useMyLocation() {
    if (!navigator.geolocation) {
      toast.error('Geolocation not supported');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        toast.success('Location found');
      },
      () => toast.error('Could not get your location')
    );
  }

  const center = location || DEFAULT_CENTER;

  return (
    <div>
      <PageHeader
        title={t('nav.findDoctors')}
        action={
          <button onClick={useMyLocation} className="btn-outline px-3 py-2 text-sm">
            <Navigation className="h-4 w-4" /> Near me
          </button>
        }
      />

      {/* Filters */}
      <div className="card mb-5 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Specialty</span>
          <select className="input" value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
            <option value="">All specialties</option>
            {SPECIALTIES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">
            Distance {location ? '' : '(enable location)'}
          </span>
          <select
            className="input"
            value={radius}
            onChange={(e) => setRadius(e.target.value)}
            disabled={!location}
          >
            <option value="">Any distance</option>
            {RADII.map((r) => (
              <option key={r} value={r}>Within {r} km</option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Map */}
        <div className="order-2 h-[360px] overflow-hidden rounded-2xl lg:order-1 lg:h-auto">
          {isLoaded ? (
            <GoogleMap
              mapContainerStyle={{ width: '100%', height: '100%', minHeight: 360 }}
              center={center}
              zoom={location ? 11 : 8}
            >
              {location && <Marker position={location} label="You" />}
              {doctors
                .filter((d) => d.lat && d.lng)
                .map((d) => (
                  <Marker
                    key={d.id}
                    position={{ lat: d.lat, lng: d.lng }}
                    onClick={() => setActive(d)}
                  />
                ))}
              {active && (
                <InfoWindow
                  position={{ lat: active.lat, lng: active.lng }}
                  onCloseClick={() => setActive(null)}
                >
                  <div className="space-y-1">
                    <p className="font-semibold">{active.name}</p>
                    <p className="text-xs text-slate-500">{active.specialty}</p>
                    <button
                      className="mt-1 rounded-lg bg-primary px-3 py-1 text-xs font-semibold text-white"
                      onClick={() => navigate(`/book/${active.id}`)}
                    >
                      {t('common.book')}
                    </button>
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          ) : (
            <div className="flex h-full min-h-[360px] items-center justify-center bg-sky-50 text-sm text-slate-500">
              <MapPin className="mr-2 h-5 w-5" /> Add a Google Maps API key to see the map
            </div>
          )}
        </div>

        {/* List */}
        <div className="order-1 space-y-3 lg:order-2">
          {loading ? (
            [1, 2, 3].map((i) => <div key={i} className="skeleton h-24 w-full" />)
          ) : doctors.length === 0 ? (
            <p className="card text-center text-slate-500">No doctors found. Try widening your filters.</p>
          ) : (
            doctors.map((d) => (
              <div key={d.id} className="card flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-100 text-primary">
                    <Stethoscope className="h-6 w-6" />
                  </span>
                  <div>
                    <p className="font-semibold">{d.name}</p>
                    <p className="text-sm text-slate-500">{d.specialty}</p>
                    {d.distanceKm != null && (
                      <p className="text-xs text-slate-400">{d.distanceKm} km away</p>
                    )}
                  </div>
                </div>
                <button className="btn-primary px-4 py-2 text-sm" onClick={() => navigate(`/book/${d.id}`)}>
                  {t('common.book')}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
