import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Loader2, Plus, Trash2, User } from 'lucide-react';
import { api } from '../../lib/api';
import PageHeader from '../../components/PageHeader';

export default function AppointmentDetailPage() {
  const { id } = useParams();
  const [appointment, setAppointment] = useState(null);
  const [medicines, setMedicines] = useState([{ name: '', dosage: '', frequency: '', duration: '' }]);
  const [instructions, setInstructions] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // The doctor appointments list carries patient info; find this one there.
    api
      .get('/appointments/doctor')
      .then((r) => setAppointment(r.data.appointments.find((a) => a.id === id) || null))
      .catch((e) => toast.error(e.message));
  }, [id]);

  function updateMed(idx, field, value) {
    setMedicines((meds) => meds.map((m, i) => (i === idx ? { ...m, [field]: value } : m)));
  }

  async function savePrescription() {
    const valid = medicines.filter((m) => m.name.trim());
    if (valid.length === 0) {
      toast.error('Add at least one medicine');
      return;
    }
    setSaving(true);
    try {
      await api.post('/prescriptions', { appointmentId: id, medicines: valid, instructions });
      toast.success('Prescription uploaded');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Appointment" />

      {appointment && (
        <div className="card mb-5 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-100 text-primary">
            <User className="h-6 w-6" />
          </span>
          <div>
            <p className="font-semibold">{appointment.patient_name}</p>
            <p className="text-sm text-slate-500">{appointment.patient_phone}</p>
            <p className="text-xs text-slate-400">{appointment.date} • {appointment.time_slot}</p>
          </div>
        </div>
      )}

      <div className="card space-y-4">
        <h2 className="font-semibold">Upload prescription</h2>
        {medicines.map((m, idx) => (
          <div key={idx} className="grid grid-cols-2 gap-2">
            <input
              className="input"
              placeholder="Medicine"
              value={m.name}
              onChange={(e) => updateMed(idx, 'name', e.target.value)}
            />
            <input
              className="input"
              placeholder="Dosage"
              value={m.dosage}
              onChange={(e) => updateMed(idx, 'dosage', e.target.value)}
            />
            <input
              className="input"
              placeholder="Frequency"
              value={m.frequency}
              onChange={(e) => updateMed(idx, 'frequency', e.target.value)}
            />
            <div className="flex gap-2">
              <input
                className="input"
                placeholder="Duration"
                value={m.duration}
                onChange={(e) => updateMed(idx, 'duration', e.target.value)}
              />
              {medicines.length > 1 && (
                <button
                  className="text-danger"
                  onClick={() => setMedicines((meds) => meds.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>
        ))}
        <button
          className="btn-outline w-full text-sm"
          onClick={() => setMedicines((m) => [...m, { name: '', dosage: '', frequency: '', duration: '' }])}
        >
          <Plus className="h-4 w-4" /> Add medicine
        </button>
        <textarea
          className="input min-h-[80px]"
          placeholder="Instructions for the patient"
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
        />
        <button className="btn-success w-full" onClick={savePrescription} disabled={saving}>
          {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
          Save & complete
        </button>
      </div>
    </div>
  );
}
