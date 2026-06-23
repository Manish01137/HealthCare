import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { HeartPulse, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import LanguageSwitcher from './LanguageSwitcher';

export default function Navbar() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const dashboardPath =
    user?.role === 'doctor'
      ? '/doctor'
      : user?.role === 'admin'
      ? '/admin'
      : '/dashboard';

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/90 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2 font-bold text-primary">
          <HeartPulse className="h-6 w-6" />
          <span className="hidden sm:inline">{t('app.name')}</span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher />
          {user ? (
            <>
              <Link to={dashboardPath} className="hidden text-sm font-medium sm:inline">
                {t('nav.dashboard')}
              </Link>
              <button onClick={handleLogout} className="btn-outline px-3 py-2 text-sm">
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">{t('nav.logout')}</span>
              </button>
            </>
          ) : (
            <Link to="/auth" className="btn-primary px-4 py-2 text-sm">
              {t('nav.login')}
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
