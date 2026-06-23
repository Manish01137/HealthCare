import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CalendarDays, BellRing, Activity, Stethoscope, MapPin } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import PageHeader from '../../components/PageHeader';
import UrgencyBadge from '../../components/UrgencyBadge';

function QuickAction({ to, icon: Icon, label, accent }) {
  return (
    <Link to={to} className="card flex flex-col items-center gap-2 text-center hover:ring-primary/30">
      <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${accent}`}>
        <Icon className="h-6 w-6 text-white" />
      </span>
      <span className="text-sm font-medium">{label}</span>
    </Link>
  );
}

export default function PatientDashboard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      api.get('/appointments/mine'),
      api.get('/reminders'),
      api.get('/symptoms/mine'),
    ])
      .then(([a, r, s]) => {
        if (a.status === 'fulfilled') setAppointments(a.value.data.appointments);
        if (r.status === 'fulfilled') setReminders(r.value.data.reminders.filter((x) => x.is_active));
        if (s.status === 'fulfilled') setLogs(s.value.data.logs);
      })
      .finally(() => setLoading(false));
  }, []);

  const upcoming = appointments.filter((a) => ['pending', 'confirmed'].includes(a.status));

  return (
    <div>
      <PageHeader title={`${t('nav.dashboard')} — ${user?.name || ''}`} subtitle={t('app.tagline')} />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <QuickAction to="/doctors" icon={MapPin} label={t('nav.findDoctors')} accent="bg-primary" />
        <QuickAction to="/symptoms" icon={Activity} label={t('nav.symptoms')} accent="bg-warning" />
        <QuickAction to="/reminders" icon={BellRing} label={t('nav.reminders')} accent="bg-success" />
        <QuickAction to="/history" icon={CalendarDays} label={t('nav.history')} accent="bg-slate-700" />
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((i) => <div key={i} className="skeleton h-40 w-full" />)}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {/* Upcoming appointments */}
          <section className="card">
            <h2 className="mb-3 flex items-center gap-2 font-semibold">
              <CalendarDays className="h-5 w-5 text-primary" /> Upcoming
            </h2>
            {upcoming.length === 0 ? (
              <p className="text-sm text-slate-500">No upcoming appointments.</p>
            ) : (
              <ul className="space-y-2">
                {upcoming.slice(0, 4).map((a) => (
                  <li key={a.id} className="rounded-lg bg-sky-50 p-2 text-sm">
                    <p className="font-medium">{a.doctor_name}</p>
                    <p className="text-slate-500">{a.date} • {a.time_slot}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Active reminders */}
          <section className="card">
            <h2 className="mb-3 flex items-center gap-2 font-semibold">
              <BellRing className="h-5 w-5 text-success" /> Active reminders
            </h2>
            {reminders.length === 0 ? (
              <p className="text-sm text-slate-500">No active reminders.</p>
            ) : (
              <ul className="space-y-2">
                {reminders.slice(0, 4).map((r) => (
                  <li key={r.id} className="rounded-lg bg-green-50 p-2 text-sm">
                    <p className="font-medium">{r.medicine_name}</p>
                    <p className="text-slate-500">{(r.reminder_times_json || []).join(', ')}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Recent symptom checks */}
          <section className="card">
            <h2 className="mb-3 flex items-center gap-2 font-semibold">
              <Stethoscope className="h-5 w-5 text-warning" /> Recent checks
            </h2>
            {logs.length === 0 ? (
              <p className="text-sm text-slate-500">No symptom checks yet.</p>
            ) : (
              <ul className="space-y-2">
                {logs.slice(0, 4).map((l) => (
                  <li key={l.id} className="flex items-center justify-between rounded-lg bg-amber-50 p-2 text-sm">
                    <span className="truncate">{(l.symptoms_json || []).join(', ')}</span>
                    <UrgencyBadge level={l.urgency_level} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
