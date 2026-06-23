import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CalendarClock, Settings, Users } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import PageHeader from '../../components/PageHeader';

function Stat({ label, value, accent }) {
  return (
    <div className="card text-center">
      <p className={`text-3xl font-bold ${accent}`}>{value}</p>
      <p className="text-sm text-slate-500">{label}</p>
    </div>
  );
}

export default function DoctorDashboard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/appointments/doctor')
      .then((r) => setAppointments(r.data.appointments))
      .finally(() => setLoading(false));
  }, []);

  const today = new Date().toISOString().slice(0, 10);
  const todays = appointments.filter((a) => a.date === today);
  const pending = appointments.filter((a) => a.status === 'pending');

  return (
    <div>
      <PageHeader
        title={`Dr. ${user?.name || ''}`}
        subtitle={t('nav.dashboard')}
        action={
          <Link to="/doctor/availability" className="btn-outline px-4 py-2 text-sm">
            <Settings className="h-4 w-4" /> Availability
          </Link>
        }
      />

      <div className="mb-6 grid grid-cols-3 gap-3">
        <Stat label="Today" value={todays.length} accent="text-primary" />
        <Stat label="Pending" value={pending.length} accent="text-warning" />
        <Stat label="Total" value={appointments.length} accent="text-slate-700" />
      </div>

      <section className="card">
        <h2 className="mb-3 flex items-center gap-2 font-semibold">
          <CalendarClock className="h-5 w-5 text-primary" /> Today's appointments
        </h2>
        {loading ? (
          <div className="space-y-2">{[1, 2].map((i) => <div key={i} className="skeleton h-16" />)}</div>
        ) : todays.length === 0 ? (
          <p className="text-sm text-slate-500">No appointments today.</p>
        ) : (
          <ul className="space-y-2">
            {todays.map((a) => (
              <li key={a.id}>
                <Link
                  to={`/doctor/appointments/${a.id}`}
                  className="flex items-center justify-between rounded-xl bg-sky-50 p-3 hover:bg-sky-100"
                >
                  <span className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-primary" />
                    <span className="font-medium">{a.patient_name}</span>
                  </span>
                  <span className="text-sm text-slate-500">{a.time_slot}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
