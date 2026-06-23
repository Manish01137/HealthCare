import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarDays, FileText, Activity } from 'lucide-react';
import { api } from '../../lib/api';
import PageHeader from '../../components/PageHeader';
import UrgencyBadge from '../../components/UrgencyBadge';

const TABS = [
  { key: 'appointments', icon: CalendarDays },
  { key: 'prescriptions', icon: FileText },
  { key: 'symptoms', icon: Activity },
];

export default function HealthHistoryPage() {
  const { t } = useTranslation();
  const [tab, setTab] = useState('appointments');
  const [data, setData] = useState({ appointments: [], prescriptions: [], symptoms: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      api.get('/appointments/mine'),
      api.get('/prescriptions/mine'),
      api.get('/symptoms/mine'),
    ])
      .then(([a, p, s]) => {
        setData({
          appointments: a.status === 'fulfilled' ? a.value.data.appointments : [],
          prescriptions: p.status === 'fulfilled' ? p.value.data.prescriptions : [],
          symptoms: s.status === 'fulfilled' ? s.value.data.logs : [],
        });
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t('nav.history')} />

      <div className="mb-5 flex gap-2">
        {TABS.map(({ key, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium ${
              tab === key ? 'bg-primary text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span className="capitalize">{key}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="skeleton h-20" />)}</div>
      ) : (
        <div className="space-y-3">
          {tab === 'appointments' &&
            (data.appointments.length === 0 ? (
              <Empty label="No appointments yet." />
            ) : (
              data.appointments.map((a) => (
                <div key={a.id} className="card flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{a.doctor_name}</p>
                    <p className="text-sm text-slate-500">{a.specialty}</p>
                    <p className="text-xs text-slate-400">{a.date} • {a.time_slot}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize">
                    {a.status}
                  </span>
                </div>
              ))
            ))}

          {tab === 'prescriptions' &&
            (data.prescriptions.length === 0 ? (
              <Empty label="No prescriptions yet." />
            ) : (
              data.prescriptions.map((p) => (
                <div key={p.id} className="card">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold">Dr. {p.doctor_name}</p>
                    <p className="text-xs text-slate-400">{p.appointment_date}</p>
                  </div>
                  <ul className="mt-2 list-inside list-disc text-sm text-slate-600">
                    {(p.medicines_json || []).map((m, i) => (
                      <li key={i}>{m.name} {m.dosage && `— ${m.dosage}`} {m.frequency && `(${m.frequency})`}</li>
                    ))}
                  </ul>
                  {p.instructions && <p className="mt-2 text-sm text-slate-500">{p.instructions}</p>}
                </div>
              ))
            ))}

          {tab === 'symptoms' &&
            (data.symptoms.length === 0 ? (
              <Empty label="No symptom checks yet." />
            ) : (
              data.symptoms.map((l) => (
                <div key={l.id} className="card">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{(l.symptoms_json || []).join(', ')}</p>
                    <UrgencyBadge level={l.urgency_level} />
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{l.ai_response}</p>
                </div>
              ))
            ))}
        </div>
      )}
    </div>
  );
}

function Empty({ label }) {
  return <p className="card text-center text-slate-500">{label}</p>;
}
