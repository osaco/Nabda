import { Link } from 'react-router-dom';
import { ar } from '@/core/i18n/ar';
import { Badge } from '@/ui/Badge';
import { Card } from '@/ui/Card';
import { DisclaimerBanner } from '@/ui/DisclaimerBanner';

export interface ModulePlaceholderPageProps {
  title: string;
  phaseLabel: string;
  showDisclaimer?: boolean;
}

export function ModulePlaceholderPage({
  title,
  phaseLabel,
  showDisclaimer = false,
}: ModulePlaceholderPageProps) {
  return (
    <div className="space-y-4">
      {showDisclaimer && <DisclaimerBanner />}
      <Card className="space-y-3 py-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="clinical">{phaseLabel}</Badge>
          <Badge variant="neutral">{ar.placeholder.comingSoonBadge}</Badge>
        </div>
        <h1 className="text-xl font-bold text-ink">{title}</h1>
        <Link
          to="/"
          className="inline-flex min-h-touch items-center rounded-xl bg-surface-subtle px-4 py-2 text-sm font-medium text-ink hover:border-pulse"
        >
          {ar.placeholder.backHome}
        </Link>
      </Card>
    </div>
  );
}
