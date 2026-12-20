import { BookOpen, Languages, Lightbulb } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ar } from '@/core/i18n/ar';
import { useLocaleStore } from '@/core/i18n/locale';
import { Badge } from '@/ui/Badge';
import { Card } from '@/ui/Card';

export type LabMicroTaskId = 'monitor' | 'esu' | 'ecg';

export function LabMicroTask({ task }: { task: LabMicroTaskId }) {
  const locale = useLocaleStore((state) => state.locale);
  const content = ar.lab.microTasks[task];

  return (
    <div className="grid gap-3 md:grid-cols-[1.45fr_1fr]">
      <Card className="space-y-2.5">
        <h3 className="flex flex-wrap items-center gap-2 text-base font-bold text-ink">
          <BookOpen className="h-4 w-4 text-pulse" aria-hidden="true" />
          <span>{content.title}</span>
          <Badge variant="draft">{ar.legal.aiDraftBadge}</Badge>
        </h3>
        <p className="text-sm leading-relaxed text-ink-muted">{content.body}</p>
        {locale === 'ar' && (
          <details className="border-t border-border pt-2 text-xs text-ink-muted">
            <summary className="cursor-pointer font-semibold text-ink">
              {ar.lab.englishContextLabel}
            </summary>
            <p dir="ltr" lang="en" className="mt-1.5 leading-relaxed">
              {content.bodyEn}
            </p>
          </details>
        )}
      </Card>

      <Card className="space-y-2.5 border-pulse/30 bg-pulse-soft/20">
        <h3 className="flex items-center gap-2 text-base font-bold text-pulse">
          <Lightbulb className="h-4 w-4" aria-hidden="true" />
          <span>{ar.lab.tryItTitle}</span>
        </h3>
        <p className="text-sm leading-relaxed text-ink">{content.prompt}</p>
        <details className="text-xs text-ink-muted">
          <summary className="cursor-pointer font-bold text-pulse">
            {ar.lab.revealExplanationLabel}
          </summary>
          <p className="mt-1.5 leading-relaxed text-ink">{content.answer}</p>
        </details>
        <div className="pt-1">
          <Link
            to="/english"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-pulse hover:underline"
          >
            <Languages className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{ar.lab.reviewTermsLink}</span>
          </Link>
        </div>
      </Card>
    </div>
  );
}
