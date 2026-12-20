import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  Download,
  Home,
  Layers,
  Moon,
  Stethoscope,
  Sun,
  WifiOff,
  Zap,
  ZapOff,
} from 'lucide-react';
import { ar } from '@/core/i18n/ar';
import { useLocaleStore } from '@/core/i18n/locale';
import { useLiteModeStore } from '@/core/litemode/store';
import { LiteModeModal } from '@/ui/LiteModeModal';

export function Layout() {
  const toggleLocale = useLocaleStore((state) => state.toggleLocale);
  const liteMode = useLiteModeStore((s) => s.liteMode);
  const toggleLiteMode = useLiteModeStore((s) => s.toggleLiteMode);
  const theme = useLiteModeStore((s) => s.theme);
  const toggleTheme = useLiteModeStore((s) => s.toggleTheme);
  const bottomTabs = [
    { to: '/', label: ar.nav.dashboard, icon: Home, end: true },
    { to: '/flashcards', label: ar.nav.flashcards, icon: Layers, end: false },
    { to: '/devices', label: ar.nav.devices, icon: Stethoscope, end: false },
    { to: '/lab', label: ar.nav.lab, icon: Activity, end: false },
    { to: '/downloads', label: ar.nav.downloads, icon: Download, end: false },
  ];
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return (
    <div className="flex min-h-dvh flex-col bg-surface text-ink">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-2 px-3">
          <NavLink
            to="/"
            className="flex min-h-touch items-center gap-2 rounded-lg pe-2 focus-visible:outline-pulse"
          >
            <img
              src="./icons/icon.svg"
              alt={ar.app.name}
              width={32}
              height={32}
              className="h-8 w-8 rounded-lg"
            />
            <span className="text-lg font-bold tracking-tight text-ink">{ar.app.name}</span>
          </NavLink>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleLocale}
              aria-label={ar.header.languageToggleAria}
              title={ar.header.languageToggleAria}
              className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-xl border border-border bg-surface-elevated px-2.5 text-xs font-bold text-ink hover:bg-surface-subtle"
            >
              {ar.header.languageToggle}
            </button>

            {!isOnline && (
              <span
                role="status"
                className="inline-flex items-center gap-1 rounded-full border border-alarm-medium/40 bg-alarm-medium/15 px-2 py-1 text-[11px] font-medium text-alarm-medium"
              >
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{ar.header.offlineStatus}</span>
              </span>
            )}

            <button
              type="button"
              onClick={toggleLiteMode}
              aria-pressed={liteMode}
              aria-label={ar.header.toggleLiteModeAria}
              title={liteMode ? ar.header.liteModeOn : ar.header.liteModeOff}
              className={`inline-flex min-h-touch min-w-touch items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium ${
                liteMode
                  ? 'border-pulse/50 bg-pulse-soft text-pulse-strong'
                  : 'border-border bg-surface-elevated text-ink-muted'
              }`}
            >
              {liteMode ? (
                <Zap className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <ZapOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {liteMode ? ar.header.liteModeOn : ar.header.liteModeOff}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={ar.header.toggleThemeAria}
              title={theme === 'dark' ? ar.header.themeLight : ar.header.themeDark}
              className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-xl border border-border bg-surface-elevated text-ink hover:bg-surface-subtle"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-3 pb-24 pt-4">
        <Outlet />
      </main>

      <nav
        aria-label={ar.nav.dashboard}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface-elevated/95 backdrop-blur-sm"
      >
        <div className="mx-auto grid max-w-4xl grid-cols-5">
          {bottomTabs.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium ${
                  isActive ? 'text-pulse' : 'text-ink-muted hover:text-ink'
                }`
              }
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      <LiteModeModal />
    </div>
  );
}
