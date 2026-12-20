import { AlertTriangle } from 'lucide-react';
import { ar } from '@/core/i18n/ar';

export function DisclaimerBanner() {
  return (
    <div
      role="note"
      aria-label={ar.legal.educationalDisclaimer}
      className="flex items-start gap-2.5 rounded-xl border border-alarm-medium/40 bg-alarm-medium/10 p-3 text-xs leading-relaxed text-ink"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-alarm-medium" aria-hidden="true" />
      <span>{ar.legal.educationalDisclaimer}</span>
    </div>
  );
}
