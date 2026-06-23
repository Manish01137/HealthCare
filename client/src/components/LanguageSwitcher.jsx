import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { LANGUAGES } from '../i18n';

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();

  return (
    <label className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-1.5">
      <Globe className="h-4 w-4 text-primary" aria-hidden />
      <select
        aria-label="Select language"
        className="bg-transparent text-sm font-medium outline-none"
        value={i18n.resolvedLanguage}
        onChange={(e) => i18n.changeLanguage(e.target.value)}
      >
        {LANGUAGES.map((lng) => (
          <option key={lng.code} value={lng.code}>
            {lng.label}
          </option>
        ))}
      </select>
    </label>
  );
}
