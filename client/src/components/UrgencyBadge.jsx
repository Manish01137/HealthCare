import { useTranslation } from 'react-i18next';

const STYLES = {
  low: 'bg-green-100 text-green-700',
  medium: 'bg-amber-100 text-amber-700',
  high: 'bg-red-100 text-red-700',
};

export default function UrgencyBadge({ level }) {
  const { t } = useTranslation();
  if (!level) return null;
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${STYLES[level]}`}>
      {t(`urgency.${level}`)}
    </span>
  );
}
