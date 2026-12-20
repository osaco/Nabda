import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  Calculator,
  Cpu,
  Download,
  FileQuestion,
  HardDrive,
  Languages,
  Layers,
  Scale,
  Stethoscope,
  Wrench,
} from 'lucide-react';
import { ar } from '@/core/i18n/ar';
import { db, ensureStudyStats } from '@/core/db';
import { formatBytes, getStorageEstimate } from '@/core/storage';
import { Badge } from '@/ui/Badge';
import { Card } from '@/ui/Card';
import { BdiLtr } from '@/ui/BdiLtr';

interface DashboardMetrics {
  dueCards: number;
  streakDays: number;
  installedPacks: number;
  storageUsed: string;
}

const QUICK_LINKS = [
  { to: '/flashcards', label: ar.nav.flashcards, icon: Layers },
  { to: '/english', label: ar.nav.english, icon: Languages },
  { to: '/devices', label: ar.nav.devices, icon: Stethoscope },
  { to: '/lab', label: ar.nav.lab, icon: Activity },
  { to: '/courses', label: ar.nav.courses, icon: BookOpen },
  { to: '/questionbank', label: ar.nav.questionbank, icon: FileQuestion },
  { to: '/calculators', label: ar.nav.calculators, icon: Calculator },
  { to: '/troubleshooting', label: ar.nav.troubleshooting, icon: Wrench },
  { to: '/circuits', label: ar.nav.circuits, icon: Cpu },
  { to: '/downloads', label: ar.nav.downloads, icon: Download },
  { to: '/attributions', label: ar.nav.attributions, icon: Scale },
];

export function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    dueCards: 0,
    streakDays: 0,
    installedPacks: 0,
    storageUsed: '—',
  });

  useEffect(() => {
    let active = true;
    async function load() {
      const now = Date.now();
      const [stats, dueCount, packCount, estimate] = await Promise.all([
        ensureStudyStats(),
        db.cardStates.where('due').belowOrEqual(now).count(),
        db.installedPacks.count(),
        getStorageEstimate(),
      ]);
      if (!active) return;
      setMetrics({
        dueCards: dueCount,
        streakDays: stats.streakDays,
        installedPacks: packCount,
        storageUsed: formatBytes(estimate.usageBytes),
      });
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-pulse/30 bg-surface-elevated p-5">
        <div className="mb-2 flex items-center gap-2">
          <Badge variant="pulse">
            <BdiLtr>PWA • Offline-First</BdiLtr>
          </Badge>
          <Badge variant="neutral">
            <BdiLtr>v{ar.app.version}</BdiLtr>
          </Badge>
        </div>
        <h1 className="text-xl font-bold text-ink">{ar.dashboard.welcomeTitle}</h1>
        <p className="mt-1 text-sm leading-relaxed text-ink-muted">
          {ar.dashboard.welcomeSubtitle}
        </p>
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

      <section className="space-y-3">
        <h2 className="text-base font-bold text-ink">{ar.dashboard.quickAccessTitle}</h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {QUICK_LINKS.map(({ to, label, icon: Icon }) => (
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
      </Card>
    </div>
  );
}
