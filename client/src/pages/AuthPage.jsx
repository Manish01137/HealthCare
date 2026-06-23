import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { Phone, ShieldCheck, UserPlus, Loader2 } from 'lucide-react';
import { sendOtp } from '../lib/firebase';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { LANGUAGES } from '../i18n';

const STEPS = { PHONE: 'phone', OTP: 'otp', ONBOARD: 'onboard' };

function roleHome(role) {
  return role === 'doctor' ? '/doctor' : role === 'admin' ? '/admin' : '/dashboard';
}

export default function AuthPage() {
  const { t, i18n } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [step, setStep] = useState(STEPS.PHONE);
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [idToken, setIdToken] = useState('');

  // Onboarding fields
  const [name, setName] = useState('');
  const [role, setRole] = useState('patient');
  const [language, setLanguage] = useState(i18n.resolvedLanguage || 'en');

  function redirectAfterAuth(user) {
    const from = location.state?.from?.pathname;
    navigate(from || roleHome(user.role), { replace: true });
  }

  async function handleSendOtp(e) {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      toast.error(t('auth.phonePlaceholder'));
      return;
    }
    const e164 = digits.length === 10 ? `+91${digits}` : `+${digits}`;
    setLoading(true);
    try {
      const result = await sendOtp(e164);
      setConfirmation(result);
      setStep(STEPS.OTP);
      toast.success(t('auth.otpSent'));
    } catch (err) {
      toast.error(err.message || t('common.error'));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    if (!confirmation) return;
    setLoading(true);
    try {
      const cred = await confirmation.confirm(otp.trim());
      const token = await cred.user.getIdToken();
      setIdToken(token);

      // Exchange Firebase token for an app session.
      const { data } = await api.post('/auth/session', { idToken: token });
      if (data.needsOnboarding) {
        setStep(STEPS.ONBOARD);
      } else {
        login(data.token, data.user);
        toast.success(t('auth.loginSuccess'));
        redirectAfterAuth(data.user);
      }
    } catch (err) {
      toast.error(err.message || t('common.error'));
    } finally {
      setLoading(false);
    }
  }

  async function handleOnboard(e) {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error(t('auth.nameLabel'));
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/auth/onboard', {
        idToken,
        name: name.trim(),
        role,
        languagePreference: language,
      });
      i18n.changeLanguage(language);
      login(data.token, data.user);
      toast.success(t('auth.accountCreated'));
      redirectAfterAuth(data.user);
    } catch (err) {
      toast.error(err.message || t('common.error'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="card space-y-5">
        <h1 className="text-center text-2xl font-bold">{t('auth.title')}</h1>

        {step === STEPS.PHONE && (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm font-medium">{t('auth.phoneLabel')}</span>
              <div className="flex items-center gap-2">
                <span className="rounded-xl bg-slate-100 px-3 py-3 text-slate-500">+91</span>
                <input
                  className="input"
                  inputMode="numeric"
                  autoComplete="tel"
                  placeholder={t('auth.phonePlaceholder')}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </label>
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Phone className="h-5 w-5" />}
              {t('auth.sendOtp')}
            </button>
          </form>
        )}

        {step === STEPS.OTP && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm font-medium">{t('auth.otpLabel')}</span>
              <input
                className="input text-center text-2xl tracking-[0.5em]"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="••••••"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />
            </label>
            <button type="submit" className="btn-success w-full" disabled={loading}>
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShieldCheck className="h-5 w-5" />}
              {t('auth.verify')}
            </button>
            <button
              type="button"
              className="w-full text-sm text-slate-500 underline"
              onClick={() => setStep(STEPS.PHONE)}
            >
              {t('auth.changeNumber')}
            </button>
          </form>
        )}

        {step === STEPS.ONBOARD && (
          <form onSubmit={handleOnboard} className="space-y-4">
            <h2 className="text-center font-semibold">{t('auth.onboardTitle')}</h2>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">{t('auth.nameLabel')}</span>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
            </label>

            <fieldset>
              <span className="mb-1 block text-sm font-medium">{t('auth.roleLabel')}</span>
              <div className="grid grid-cols-2 gap-3">
                {['patient', 'doctor'].map((r) => (
                  <button
                    type="button"
                    key={r}
                    onClick={() => setRole(r)}
                    className={`rounded-xl border-2 px-4 py-3 font-medium ${
                      role === r ? 'border-primary bg-sky-50 text-primary' : 'border-slate-200'
                    }`}
                  >
                    {t(`auth.role${r.charAt(0).toUpperCase() + r.slice(1)}`)}
                  </button>
                ))}
              </div>
            </fieldset>

            <label className="block">
              <span className="mb-1 block text-sm font-medium">{t('auth.languageLabel')}</span>
              <select className="input" value={language} onChange={(e) => setLanguage(e.target.value)}>
                {LANGUAGES.map((lng) => (
                  <option key={lng.code} value={lng.code}>
                    {lng.label}
                  </option>
                ))}
              </select>
            </label>

            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <UserPlus className="h-5 w-5" />}
              {t('auth.continue')}
            </button>
          </form>
        )}
      </div>

      {/* Invisible reCAPTCHA mount point for Firebase phone auth */}
      <div id="recaptcha-container" />
    </div>
  );
}
