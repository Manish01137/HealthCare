import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { Plus, Trash2, BellRing, Loader2 } from 'lucide-react';
import { api } from '../../lib/api';
import PageHeader from '../../components/PageHeader';

const EMPTY = {
  medicineName: '',
  dosage: '',
  frequency: '',
  startDate: new Date().toISOString().slice(0, 10),
  endDate: '',
  reminderTimes: ['08:00'],
};

export default function RemindersPage() {
  const { t } = useTranslation();
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/reminders');
      setReminders(data.reminders);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function updateTime(idx, value) {
    setForm((f) => {
      const times = [...f.reminderTimes];
      times[idx] = value;
      return { ...f, reminderTimes: times };
    });
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form };
      if (!payload.endDate) delete payload.endDate;
      await api.post('/reminders', payload);
      toast.success('Reminder added');
      setForm(EMPTY);
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(id) {
    try {
      await api.delete(`/reminders/${id}`);
      setReminders((r) => r.filter((x) => x.id !== id));
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={t('nav.reminders')}
        action={
          <button className="btn-primary px-4 py-2 text-sm" onClick={() => setShowForm((s) => !s)}>
            <Plus className="h-4 w-4" /> {t('common.add')}
          </button>
        }
      />

      {showForm && (
        <form onSubmit={handleSave} className="card mb-5 space-y-3">
          <input
            className="input"
            placeholder="Medicine name"
            value={form.medicineName}
            required
            onChange={(e) => setForm({ ...form, medicineName: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              className="input"
              placeholder="Dosage (e.g. 1 tablet)"
              value={form.dosage}
              onChange={(e) => setForm({ ...form, dosage: e.target.value })}
            />
            <input
              className="input"
              placeholder="Frequency (e.g. twice a day)"
              value={form.frequency}
              onChange={(e) => setForm({ ...form, frequency: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm">
              Start
              <input
                type="date"
                className="input"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              />
            </label>
            <label className="text-sm">
              End (optional)
              <input
                type="date"
                className="input"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
            </label>
          </div>
          <div>
            <span className="text-sm font-medium">Reminder times</span>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              {form.reminderTimes.map((tVal, idx) => (
                <input
                  key={idx}
                  type="time"
                  className="input w-32"
                  value={tVal}
                  onChange={(e) => updateTime(idx, e.target.value)}
                />
              ))}
              <button
                type="button"
                className="btn-outline px-3 py-2 text-sm"
                onClick={() => setForm((f) => ({ ...f, reminderTimes: [...f.reminderTimes, '20:00'] }))}
              >
                + time
              </button>
            </div>
          </div>
          <button className="btn-success w-full" disabled={saving}>
            {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
            {t('common.save')}
          </button>
        </form>
      )}

      <div className="space-y-3">
        {loading ? (
          [1, 2].map((i) => <div key={i} className="skeleton h-20 w-full" />)
        ) : reminders.length === 0 ? (
          <p className="card text-center text-slate-500">No reminders yet. Add your first medicine.</p>
        ) : (
          reminders.map((r) => (
            <div key={r.id} className="card flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-green-100 text-success">
                  <BellRing className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold">{r.medicine_name}</p>
                  <p className="text-sm text-slate-500">
                    {r.dosage} {r.frequency && `• ${r.frequency}`}
                  </p>
                  <p className="text-xs text-slate-400">
                    {(r.reminder_times_json || []).join(', ')}
                  </p>
                </div>
              </div>
              <button
                className="text-danger hover:text-red-600"
                onClick={() => remove(r.id)}
                aria-label={t('common.delete')}
              >
                <Trash2 className="h-5 w-5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
