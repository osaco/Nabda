import { ExternalLink, Scale } from 'lucide-react';
import attributionsData from '../../../content/ATTRIBUTIONS.json';
import { ar } from '@/core/i18n/ar';
import { useLocaleStore } from '@/core/i18n/locale';
import { AttributionsFileSchema } from '@/core/schemas/content';
import { Badge } from '@/ui/Badge';
import { BdiLtr } from '@/ui/BdiLtr';
import { Card } from '@/ui/Card';

const parsed = AttributionsFileSchema.safeParse(attributionsData);
const entries = parsed.success ? parsed.data.attributions : [];

export function AttributionsPage() {
  const locale = useLocaleStore((state) => state.locale);
  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <div className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-pulse" aria-hidden="true" />
          <h1 className="text-xl font-bold text-ink">{ar.attributions.title}</h1>
        </div>
        <p className="text-sm leading-relaxed text-ink-muted">{ar.attributions.subtitle}</p>
      </header>

      {entries.length === 0 ? (
        <Card>
          <p className="text-sm text-ink-muted">{ar.attributions.empty}</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {entries.map((item) => (
            <Card key={item.id} className="space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="text-sm font-bold text-ink">
                  <BdiLtr>{item.title}</BdiLtr>
                </h2>
                <Badge variant="pulse">
                  <BdiLtr>{item.license}</BdiLtr>
                </Badge>
              </div>
              <p className="text-xs text-ink-muted">
                {ar.attributions.authorLabel}: <BdiLtr>{item.author}</BdiLtr>
              </p>
              {(locale === 'en' ? item.notesEn ?? item.notesAr : item.notesAr) && (
                <p className="text-xs leading-relaxed text-ink">
                  {locale === 'en' ? item.notesEn ?? item.notesAr : item.notesAr}
                </p>
              )}
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-touch items-center gap-1.5 text-xs font-medium text-clinical underline-offset-4 hover:underline"
              >
                <span>{ar.attributions.linkLabel}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
