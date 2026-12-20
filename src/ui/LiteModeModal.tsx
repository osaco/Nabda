import { Zap } from 'lucide-react';
import { ar } from '@/core/i18n/ar';
import { useLiteModeStore } from '@/core/litemode/store';
import { Button } from './Button';

export function LiteModeModal() {
  const hasSeen = useLiteModeStore((s) => s.hasSeenLiteExplainer);
  const dismiss = useLiteModeStore((s) => s.dismissLiteExplainer);
  const setLiteMode = useLiteModeStore((s) => s.setLiteMode);

  if (hasSeen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lite-explainer-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface-elevated p-5 shadow-xl">
        <div className="mb-3 flex items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pulse-soft text-pulse">
            <Zap className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 id="lite-explainer-title" className="text-lg font-bold text-ink">
            {ar.liteExplainer.title}
          </h2>
        </div>

        <p className="mb-3 text-sm leading-relaxed text-ink-muted">{ar.liteExplainer.body}</p>

        <ul className="mb-5 list-disc space-y-2 ps-5 text-sm leading-relaxed text-ink">
          {ar.liteExplainer.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Button
            variant="primary"
            className="w-full"
            onClick={() => {
              setLiteMode(true);
              dismiss();
            }}
          >
            {ar.liteExplainer.keepOn}
          </Button>
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => {
              setLiteMode(false);
              dismiss();
            }}
          >
            {ar.liteExplainer.turnOff}
          </Button>
        </div>
      </div>
    </div>
  );
}
