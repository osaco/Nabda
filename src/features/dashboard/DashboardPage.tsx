import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Box,
  BookOpen,
  Calculator,
  Cpu,
  Download,
  FileQuestion,
  Flame,
  FolderKanban,
  HardDrive,
  Languages,
  Layers,
  Scale,
  Stethoscope,
  Wrench,
} from 'lucide-react';
import { db, ensureStudyStats } from '@/core/db';
import { ar } from '@/core/i18n/ar';
import { useLocaleStore } from '@/core/i18n/locale';
import { isDue, isLeech } from '@/core/srs/engine';
import { formatBytes, getStorageEstimate } from '@/core/storage';
import { Badge } from '@/ui/Badge';
import { BdiLtr } from '@/ui/BdiLtr';
import { Card } from '@/ui/Card';

interface DashboardMetrics {
  dueCards: number;
  leechCards: number;
  streakDays: number;
  installedPacks: number;
  totalDecks: number;
  storageUsed: string;
}

export function DashboardPage() {
  const locale = useLocaleStore((state) => state.locale);
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    dueCards: 0,
    leechCards: 0,
    streakDays: 0,
    installedPacks: 0,
    totalDecks: 0,
    storageUsed: '—',
  });
  const quickLinks = [
    { to: '/flashcards', label: ar.nav.flashcards, icon: Layers },
    { to: '/english', label: ar.nav.english, icon: Languages },
    { to: '/downloads', label: ar.nav.downloads, icon: Download },
    { to: '/devices', label: ar.nav.devices, icon: Stethoscope },
    { to: '/lab', label: ar.nav.lab, icon: Activity },
    { to: '/courses', label: ar.nav.courses, icon: BookOpen },
    { to: '/questionbank', label: ar.nav.questionbank, icon: FileQuestion },
    { to: '/calculators', label: ar.nav.calculators, icon: Calculator },
    { to: '/troubleshooting', label: ar.nav.troubleshooting, icon: Wrench },
    { to: '/explorer3d', label: ar.nav.explorer3d, icon: Box },
    { to: '/circuits', label: ar.nav.circuits, icon: Cpu },
    { to: '/projects', label: ar.nav.projects, icon: FolderKanban },
    { to: '/attributions', label: ar.nav.attributions, icon: Scale },
  ];

  useEffect(() => {
    let active = true;
    async function load() {
      const now = Date.now();
      const [stats, cards, states, packCount, deckCount, estimate] = await Promise.all([
        ensureStudyStats(),
        db.cards.toArray(),
        db.cardStates.toArray(),
        db.installedPacks.count(),
        db.decks.count(),
        getStorageEstimate(),
      ]);

      const stateMap = new Map(states.map((s) => [s.cardId, s]));
      let dueCount = 0;
      let leechCount = 0;

      for (const c of cards) {
        const st = stateMap.get(c.id);
        if (!st || isDue(st, now)) dueCount += 1;
        if (st && isLeech(st)) leechCount += 1;
      }

      if (!active) return;
      setMetrics({
        dueCards: dueCount,
        leechCards: leechCount,
        streakDays: stats.streakDays,
        installedPacks: packCount,
        totalDecks: deckCount,
        storageUsed: formatBytes(estimate.usageBytes),
      });
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} className="space-y-5">
      <section className="rounded-2xl border border-pulse/30 bg-surface-elevated p-5 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="pulse">
            <BdiLtr>PWA • Offline-First</BdiLtr>
          </Badge>
          <Badge variant="neutral">
            <BdiLtr>v{ar.app.version}</BdiLtr>
          </Badge>
        </div>
        <div>
          <h1 className="text-xl font-bold text-ink">{ar.dashboard.welcomeTitle}</h1>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            {ar.dashboard.welcomeSubtitle}
          </p>
        </div>
        <div>
          {metrics.dueCards > 0 ? (
            <Link
              to="/flashcards"
              className="inline-flex min-h-touch items-center gap-2 rounded-xl bg-pulse px-4 py-2.5 text-sm font-bold text-surface hover:bg-pulse-strong"
            >
              <Layers className="h-4 w-4" aria-hidden="true" />
              <span>
                {ar.dashboard.startReviewCta} ({metrics.dueCards})
              </span>
            </Link>
          ) : metrics.totalDecks === 0 ? (
            <Link
              to="/downloads"
              className="inline-flex min-h-touch items-center gap-2 rounded-xl bg-pulse px-4 py-2.5 text-sm font-bold text-surface hover:bg-pulse-strong"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{ar.dashboard.downloadStarterCta}</span>
            </Link>
          ) : null}
        </div>
      </section>

      <section aria-label={ar.nav.dashboard} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="space-y-1">
          <p className="text-xs text-ink-muted">{ar.dashboard.dueCardsLabel}</p>
          <p className="text-2xl font-bold text-pulse">{metrics.dueCards}</p>
        </Card>
        <Card className="space-y-1">
          <p className="text-xs text-ink-muted">{ar.dashboard.streakLabel}</p>
          <p className="text-2xl font-bold text-clinical">
            {metrics.streakDays} <span className="text-xs font-normal">{ar.units.days}</span>
          </p>
        </Card>
        <Card className="space-y-1">
          <p className="text-xs text-ink-muted">{ar.dashboard.packsReadyLabel}</p>
          <p className="text-2xl font-bold text-ink">{metrics.installedPacks}</p>
        </Card>
        <Card className="space-y-1">
          <div className="flex items-center gap-1 text-xs text-ink-muted">
            <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{ar.dashboard.storageLabel}</span>
          </div>
          <p className="text-lg font-bold text-ink">
            <BdiLtr>{metrics.storageUsed}</BdiLtr>
          </p>
        </Card>
      </section>

      {metrics.leechCards > 0 && (
        <Link
          to="/flashcards"
          className="flex min-h-touch items-center justify-between rounded-xl border border-alarm-high/40 bg-alarm-high/10 px-4 py-3 text-sm font-bold text-alarm-high"
        >
          <span className="flex items-center gap-2">
            <Flame className="h-4 w-4" aria-hidden="true" />
            <span>{ar.dashboard.leechesLabel}</span>
          </span>
          <span>{metrics.leechCards}</span>
        </Link>
      )}

      <section className="space-y-3">
        <h2 className="text-base font-bold text-ink">{ar.dashboard.quickAccessTitle}</h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {quickLinks.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex min-h-touch items-center gap-3 rounded-xl border border-border bg-surface-elevated px-3.5 py-3 text-sm font-medium text-ink hover:border-pulse/60 hover:bg-surface-subtle"
            >
              <Icon className="h-5 w-5 shrink-0 text-pulse" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </Link>
          ))}
        </div>
      </section>

      <Card className="border-clinical/30 bg-clinical/5">
        <h2 className="text-sm font-bold text-clinical">{ar.dashboard.phaseBannerTitle}</h2>
        <p className="mt-1 text-xs leading-relaxed text-ink-muted">
          {ar.dashboard.phaseBannerBody}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            to="/explorer3d"
            className="inline-flex items-center gap-1.5 rounded-lg border border-clinical/40 bg-surface-elevated px-3 py-1.5 text-xs font-semibold text-clinical hover:bg-clinical/10"
          >
            <Box className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{ar.nav.explorer3d}</span>
          </Link>
          <Link
            to="/circuits"
            className="inline-flex items-center gap-1.5 rounded-lg border border-clinical/40 bg-surface-elevated px-3 py-1.5 text-xs font-semibold text-clinical hover:bg-clinical/10"
          >
            <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{ar.nav.circuits}</span>
          </Link>
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 rounded-lg border border-clinical/40 bg-surface-elevated px-3 py-1.5 text-xs font-semibold text-clinical hover:bg-clinical/10"
          >
            <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{ar.nav.projects}</span>
          </Link>
        </div>
      </Card>
    </div>
  );
}
