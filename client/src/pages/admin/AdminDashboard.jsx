import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Users, Stethoscope, CalendarDays, Activity } from 'lucide-react';
import { api } from '../../lib/api';
import PageHeader from '../../components/PageHeader';

function Stat({ icon: Icon, label, value, accent }) {
  return (
    <div className="card flex items-center gap-3">
      <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${accent}`}>
        <Icon className="h-5 w-5 text-white" />
      </span>
      <div>
        <p className="text-2xl font-bold">{value ?? '—'}</p>
        <p className="text-sm text-slate-500">{label}</p>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/stats').then((r) => setStats(r.data.stats)).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader
        title="Admin Dashboard"
        action={
          <Link to="/admin/verify" className="btn-primary px-4 py-2 text-sm">
            <ShieldCheck className="h-4 w-4" /> Verify doctors
          </Link>
        }
      />

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-20" />)}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat icon={Users} label="Total users" value={stats?.total_users} accent="bg-primary" />
          <Stat icon={Stethoscope} label="Doctors" value={stats?.total_doctors} accent="bg-success" />
          <Stat icon={ShieldCheck} label="Pending doctors" value={stats?.pending_doctors} accent="bg-warning" />
          <Stat icon={CalendarDays} label="Appointments" value={stats?.total_appointments} accent="bg-slate-700" />
          <Stat icon={Users} label="Patients" value={stats?.total_patients} accent="bg-primary" />
          <Stat icon={ShieldCheck} label="Verified doctors" value={stats?.verified_doctors} accent="bg-success" />
          <Stat icon={CalendarDays} label="Completed visits" value={stats?.completed_appointments} accent="bg-slate-700" />
          <Stat icon={Activity} label="Symptom checks" value={stats?.total_symptom_checks} accent="bg-warning" />
        </div>
      )}
    </div>
  );
}
