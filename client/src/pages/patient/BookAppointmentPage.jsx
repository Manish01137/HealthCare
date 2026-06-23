import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { CalendarDays, Loader2, Stethoscope } from 'lucide-react';
import { api } from '../../lib/api';
import PageHeader from '../../components/PageHeader';

function nextDays(count) {
  const days = [];
  for (let i = 0; i < count; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

export default function BookAppointmentPage() {
  const { doctorId } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [doctor, setDoctor] = useState(null);
  const [date, setDate] = useState(nextDays(1)[0]);
  const [slots, setSlots] = useState([]);
  const [slot, setSlot] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    api.get(`/doctors/${doctorId}`).then((r) => setDoctor(r.data.doctor)).catch((e) => toast.error(e.message));
  }, [doctorId]);

  useEffect(() => {
    setLoadingSlots(true);
    setSlot('');
    api
      .get('/appointments/availability', { params: { doctorId, date } })
      .then((r) => setSlots(r.data.slots))
      .catch((e) => toast.error(e.message))
      .finally(() => setLoadingSlots(false));
  }, [doctorId, date]);

  async function handleBook() {
    if (!slot) return;
    setBooking(true);
    try {
      await api.post('/appointments', { doctorId, date, timeSlot: slot });
      toast.success('Appointment confirmed! SMS sent.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBooking(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={t('landing.bookDoctor')} />

      {doctor && (
        <div className="card mb-5 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-100 text-primary">
            <Stethoscope className="h-6 w-6" />
          </span>
          <div>
            <p className="font-semibold">{doctor.name}</p>
            <p className="text-sm text-slate-500">{doctor.specialty}</p>
            {doctor.clinicAddress && <p className="text-xs text-slate-400">{doctor.clinicAddress}</p>}
          </div>
        </div>
      )}

      <div className="card space-y-5">
        <div>
          <h2 className="mb-2 flex items-center gap-2 font-semibold">
            <CalendarDays className="h-5 w-5 text-primary" /> Select a date
          </h2>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {nextDays(7).map((d) => {
              const day = new Date(d);
              return (
                <button
                  key={d}
                  onClick={() => setDate(d)}
                  className={`min-w-[64px] rounded-xl border-2 px-3 py-2 text-center ${
                    date === d ? 'border-primary bg-sky-50 text-primary' : 'border-slate-200'
                  }`}
                >
                  <div className="text-xs">{day.toLocaleDateString(undefined, { weekday: 'short' })}</div>
                  <div className="text-lg font-semibold">{day.getDate()}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h2 className="mb-2 font-semibold">Available time slots</h2>
          {loadingSlots ? (
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="skeleton h-11" />)}
            </div>
          ) : slots.length === 0 ? (
            <p className="text-sm text-slate-500">No slots offered on this day. Try another date.</p>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slots.map((s) => (
                <button
                  key={s.slot}
                  disabled={!s.available}
                  onClick={() => setSlot(s.slot)}
                  className={`rounded-xl border-2 py-2.5 text-sm font-medium ${
                    !s.available
                      ? 'cursor-not-allowed border-slate-100 bg-slate-100 text-slate-400 line-through'
                      : slot === s.slot
                      ? 'border-primary bg-primary text-white'
                      : 'border-slate-200'
                  }`}
                >
                  {s.slot}
                </button>
              ))}
            </div>
          )}
        </div>

        <button className="btn-success w-full" disabled={!slot || booking} onClick={handleBook}>
          {booking ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
          {t('common.confirm')} {slot && `— ${date} ${slot}`}
        </button>
      </div>
    </div>
  );
}
