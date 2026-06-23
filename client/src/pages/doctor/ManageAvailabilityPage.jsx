import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import { api } from '../../lib/api';
import PageHeader from '../../components/PageHeader';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
// Default selectable half-hour slots from 09:00 to 17:00
const ALL_SLOTS = Array.from({ length: 17 }, (_, i) => {
  const h = 9 + Math.floor(i / 2);
  const m = i % 2 === 0 ? '00' : '30';
  return `${String(h).padStart(2, '0')}:${m}`;
});

export default function ManageAvailabilityPage() {
  const { t } = useTranslation();
  const [availability, setAvailability] = useState(
    DAYS.reduce((acc, d) => ({ ...acc, [d]: [] }), {})
  );
  const [saving, setSaving] = useState(false);

  function toggle(day, slot) {
    setAvailability((prev) => {
      const set = new Set(prev[day]);
      set.has(slot) ? set.delete(slot) : set.add(slot);
      return { ...prev, [day]: [...set].sort() };
    });
  }

  async function save() {
    setSaving(true);
    try {
      // Drop empty days to keep availability_json compact.
      const compact = Object.fromEntries(
        Object.entries(availability).filter(([, slots]) => slots.length > 0)
      );
      await api.put('/doctors/me', { availability: compact });
      toast.success('Availability saved');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Manage Availability" subtitle="Tap the slots you are available each day." />

      <div className="space-y-4">
        {DAYS.map((day) => (
          <div key={day} className="card">
            <h2 className="mb-2 font-semibold capitalize">{day}</h2>
            <div className="flex flex-wrap gap-2">
              {ALL_SLOTS.map((slot) => {
                const on = availability[day].includes(slot);
                return (
                  <button
                    key={slot}
                    onClick={() => toggle(day, slot)}
                    className={`rounded-lg border-2 px-3 py-1.5 text-sm ${
                      on ? 'border-primary bg-primary text-white' : 'border-slate-200'
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <button className="btn-primary mt-5 w-full" onClick={save} disabled={saving}>
        {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
        {t('common.save')}
      </button>
    </div>
  );
}
