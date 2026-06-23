import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Stethoscope, Activity, BellRing, MapPin } from 'lucide-react';

function Feature({ icon: Icon, title, body, accent }) {
  return (
    <div className="card flex flex-col gap-3">
      <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${accent}`}>
        <Icon className="h-6 w-6 text-white" />
      </span>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="text-sm text-slate-600">{body}</p>
    </div>
  );
}

export default function LandingPage() {
  const { t } = useTranslation();

  return (
    <div className="space-y-12">
      {/* Hero */}
      <section className="grid items-center gap-8 pt-6 md:grid-cols-2">
        <div className="space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full bg-sky-100 px-3 py-1 text-sm font-medium text-primary">
            <MapPin className="h-4 w-4" /> {t('app.tagline')}
          </span>
          <h1 className="text-3xl font-bold leading-tight text-slate-900 sm:text-4xl md:text-5xl">
            {t('landing.heroTitle')}
          </h1>
          <p className="text-lg text-slate-600">{t('landing.heroSubtitle')}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link to="/doctors" className="btn-primary">
              <Stethoscope className="h-5 w-5" />
              {t('landing.bookDoctor')}
            </Link>
            <Link to="/symptoms" className="btn-outline">
              <Activity className="h-5 w-5" />
              {t('landing.checkSymptoms')}
            </Link>
          </div>
        </div>

        <div className="relative">
          <div className="aspect-square rounded-3xl bg-gradient-to-br from-sky-200 via-sky-100 to-white p-8 shadow-inner">
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <Stethoscope className="h-24 w-24 text-primary" />
              <p className="max-w-xs text-sm font-medium text-slate-600">
                {t('landing.ctaBody')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Feature
          icon={MapPin}
          accent="bg-primary"
          title={t('landing.feature1Title')}
          body={t('landing.feature1Body')}
        />
        <Feature
          icon={Activity}
          accent="bg-warning"
          title={t('landing.feature2Title')}
          body={t('landing.feature2Body')}
        />
        <Feature
          icon={BellRing}
          accent="bg-success"
          title={t('landing.feature3Title')}
          body={t('landing.feature3Body')}
        />
      </section>

      {/* CTA */}
      <section className="rounded-3xl bg-primary px-6 py-10 text-center text-white">
        <h2 className="text-2xl font-bold sm:text-3xl">{t('landing.ctaTitle')}</h2>
        <p className="mt-2 text-sky-100">{t('landing.ctaBody')}</p>
        <Link to="/auth" className="btn mt-5 bg-white text-primary hover:bg-sky-50">
          {t('nav.login')}
        </Link>
      </section>
    </div>
  );
}
