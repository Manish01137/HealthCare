import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { Loader2, ArrowRight, ArrowLeft, Activity } from 'lucide-react';
import { api } from '../../lib/api';
import PageHeader from '../../components/PageHeader';
import UrgencyBadge from '../../components/UrgencyBadge';

const BODY_AREAS = [
  { key: 'head', emoji: '🧠', label: 'Head' },
  { key: 'chest', emoji: '🫁', label: 'Chest' },
  { key: 'stomach', emoji: '🤰', label: 'Stomach' },
  { key: 'limbs', emoji: '🦵', label: 'Arms / Legs' },
  { key: 'skin', emoji: '🩹', label: 'Skin' },
  { key: 'general', emoji: '🌡️', label: 'General / Fever' },
];

const COMMON_SYMPTOMS = [
  'Fever', 'Headache', 'Cough', 'Cold', 'Body pain', 'Stomach pain',
  'Vomiting', 'Diarrhea', 'Dizziness', 'Breathing difficulty', 'Rash', 'Weakness',
];

export default function SymptomCheckerPage() {
  const { t, i18n } = useTranslation();
  const [step, setStep] = useState(1);
  const [bodyArea, setBodyArea] = useState('');
  const [selected, setSelected] = useState([]);
  const [freeText, setFreeText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  function toggleSymptom(s) {
    setSelected((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  }

  async function handleSubmit() {
    const symptoms = [...selected];
    if (freeText.trim()) symptoms.push(freeText.trim());
    if (symptoms.length === 0) {
      toast.error('Please select at least one symptom');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/symptoms/check', {
        symptoms,
        bodyArea,
        language: i18n.resolvedLanguage || 'en',
      });
      setResult(data.result);
      setStep(4);
    } catch (err) {
      toast.error(err.message || t('common.error'));
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setStep(1);
    setBodyArea('');
    setSelected([]);
    setFreeText('');
    setResult(null);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={t('nav.symptoms')} subtitle={t('landing.feature2Body')} />

      {/* Progress */}
      <div className="mb-6 flex gap-2">
        {[1, 2, 3].map((s) => (
          <div
            key={s}
            className={`h-2 flex-1 rounded-full ${step >= s ? 'bg-primary' : 'bg-slate-200'}`}
          />
        ))}
      </div>

      {step === 1 && (
        <div className="card space-y-4">
          <h2 className="font-semibold">1. Where is the problem?</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {BODY_AREAS.map((a) => (
              <button
                key={a.key}
                onClick={() => setBodyArea(a.key)}
                className={`rounded-xl border-2 p-4 text-center ${
                  bodyArea === a.key ? 'border-primary bg-sky-50' : 'border-slate-200'
                }`}
              >
                <div className="text-3xl">{a.emoji}</div>
                <div className="mt-1 text-sm font-medium">{a.label}</div>
              </button>
            ))}
          </div>
          <button
            className="btn-primary w-full"
            disabled={!bodyArea}
            onClick={() => setStep(2)}
          >
            {t('common.next')} <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="card space-y-4">
          <h2 className="font-semibold">2. Select your symptoms</h2>
          <div className="flex flex-wrap gap-2">
            {COMMON_SYMPTOMS.map((s) => (
              <button
                key={s}
                onClick={() => toggleSymptom(s)}
                className={`rounded-full border-2 px-4 py-2 text-sm font-medium ${
                  selected.includes(s) ? 'border-primary bg-primary text-white' : 'border-slate-200'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="flex gap-3">
            <button className="btn-outline flex-1" onClick={() => setStep(1)}>
              <ArrowLeft className="h-5 w-5" /> {t('common.back')}
            </button>
            <button className="btn-primary flex-1" onClick={() => setStep(3)}>
              {t('common.next')} <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="card space-y-4">
          <h2 className="font-semibold">3. Describe in your own words (optional)</h2>
          <textarea
            className="input min-h-[120px]"
            placeholder="e.g. Fever since 2 days, feeling very weak…"
            value={freeText}
            onChange={(e) => setFreeText(e.target.value)}
          />
          <div className="flex gap-3">
            <button className="btn-outline flex-1" onClick={() => setStep(2)}>
              <ArrowLeft className="h-5 w-5" /> {t('common.back')}
            </button>
            <button className="btn-success flex-1" onClick={handleSubmit} disabled={loading}>
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Activity className="h-5 w-5" />}
              Check
            </button>
          </div>
        </div>
      )}

      {step === 4 && result && (
        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Result</h2>
            <UrgencyBadge level={result.urgency} />
          </div>
          <div
            className={`rounded-xl border-l-4 p-4 ${
              result.urgency === 'high'
                ? 'border-danger bg-red-50'
                : result.urgency === 'medium'
                ? 'border-warning bg-amber-50'
                : 'border-success bg-green-50'
            }`}
          >
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {result.aiResponse}
            </p>
          </div>
          <p className="text-xs text-slate-400">
            This is AI guidance, not a medical diagnosis. For emergencies, go to the nearest hospital.
          </p>
          <button className="btn-outline w-full" onClick={reset}>
            Check again
          </button>
        </div>
      )}
    </div>
  );
}
