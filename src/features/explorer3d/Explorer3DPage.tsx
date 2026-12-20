import { Suspense, lazy, useCallback, useMemo, useState } from 'react';
import { Box, Layers } from 'lucide-react';
import { ar } from '@/core/i18n/ar';
import { useLocaleStore } from '@/core/i18n/locale';
import { useLiteModeStore } from '@/core/litemode/store';
import { Link } from 'react-router-dom';
import { Badge } from '@/ui/Badge';
import { BdiLtr } from '@/ui/BdiLtr';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { DisclaimerBanner } from '@/ui/DisclaimerBanner';
import { EXPLORER_MODELS } from './models';
import { SvgFallback2D } from './SvgFallback2D';

const ThreeViewport = lazy(() =>
  import('./ThreeViewport').then((m) => ({ default: m.ThreeViewport })),
);

export function Explorer3DPage() {
  const locale = useLocaleStore((state) => state.locale);
  const liteMode = useLiteModeStore((s) => s.liteMode);
  const [modelId, setModelId] = useState<string>(EXPLORER_MODELS[0]!.id);
  const [manual3d, setManual3d] = useState<boolean>(false);
  const [webglFailed, setWebglFailed] = useState<boolean>(false);
  const [rotationDeg, setRotationDeg] = useState<number>(28);
  const [exploded, setExploded] = useState<boolean>(false);
  const [insideView, setInsideView] = useState<boolean>(false);

  const model = useMemo(
    () => EXPLORER_MODELS.find((m) => m.id === modelId) ?? EXPLORER_MODELS[0]!,
    [modelId],
  );

  const use3d = !webglFailed && (manual3d || !liteMode);
  const insideActive = use3d && insideView;
  const activeParts = insideActive ? model.internals : model.parts;
  const [selectedPartId, setSelectedPartId] = useState<string>(model.parts[0]!.id);
  const selectedPart = activeParts.find((p) => p.id === selectedPartId) ?? activeParts[0]!;
  const handleWebglError = useCallback(() => setWebglFailed(true), []);

  const handleModelChange = (nextId: string) => {
    const nextModel = EXPLORER_MODELS.find((m) => m.id === nextId) ?? EXPLORER_MODELS[0]!;
    setModelId(nextModel.id);
    setSelectedPartId((use3d && insideView ? nextModel.internals : nextModel.parts)[0]!.id);
  };

  const toggleInsideView = () => {
    const next = !insideView;
    setInsideView(next);
    setSelectedPartId((next ? model.internals : model.parts)[0]!.id);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-ink">{ar.explorer3d.title}</h1>
        <p className="mt-1 text-sm text-ink-muted">{ar.explorer3d.subtitle}</p>
      </div>

      <DisclaimerBanner />

      {/* Model selector + 2D/3D toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {EXPLORER_MODELS.map((m) => (
            <Button
              key={m.id}
              variant={m.id === model.id ? 'primary' : 'secondary'}
              onClick={() => handleModelChange(m.id)}
            >
              {locale === 'en' ? m.nameEn : <>{m.nameAr} (<BdiLtr>{m.nameEn}</BdiLtr>)</>}
            </Button>
          ))}
        </div>

        <div className="flex gap-2">
          <Button
            variant={!use3d ? 'primary' : 'secondary'}
            onClick={() => setManual3d(false)}
          >
            <Layers className="h-4 w-4" />
            {ar.explorer3d.mode2dBtn}
          </Button>
          <Button
            variant={use3d ? 'primary' : 'secondary'}
            disabled={webglFailed}
            onClick={() => setManual3d(true)}
          >
            <Box className="h-4 w-4" />
            {ar.explorer3d.mode3dBtn}
          </Button>
        </div>
      </div>

      {liteMode && !manual3d && !webglFailed && (
        <p className="rounded-xl border border-accent/30 bg-accent/10 px-3 py-2 text-xs text-ink">
          {ar.explorer3d.liteFallbackNote}
        </p>
      )}
      {webglFailed && (
        <p className="rounded-xl border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning">
          {ar.explorer3d.noWebglNote}
        </p>
      )}

      <p className="rounded-xl border border-line bg-surface-alt px-3 py-2 text-xs leading-relaxed text-ink-muted">
        {ar.explorer3d.modelNote}{' '}
        <Link to="/attributions" className="font-semibold text-pulse underline underline-offset-2">
          {ar.explorer3d.attributionLink}
        </Link>
      </p>

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="space-y-3">
          {use3d ? (
            <Suspense
              fallback={
                <div className="flex h-[280px] items-center justify-center rounded-2xl border border-line bg-[#060D14] text-sm text-ink-muted">
                  {ar.explorer3d.loadingLabel}
                </div>
              }
            >
              <ThreeViewport
                model={model}
                selectedPartId={selectedPart.id}
                rotationDeg={rotationDeg}
                exploded={exploded}
                insideView={insideActive}
                onWebglError={handleWebglError}
              />
            </Suspense>
          ) : (
            <SvgFallback2D
              model={model}
              selectedPartId={selectedPart.id}
              onSelectPart={setSelectedPartId}
            />
          )}

          {use3d && (
            <Card className="flex flex-wrap items-center justify-between gap-3 py-3">
              <label className="flex flex-1 items-center gap-3 text-xs font-semibold text-ink">
                <span>{ar.explorer3d.rotateLabel}</span>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={rotationDeg}
                  onChange={(e) => setRotationDeg(Number(e.target.value))}
                  className="h-2 flex-1 accent-accent"
                />
                <BdiLtr>{rotationDeg}°</BdiLtr>
              </label>
              <Button
                variant={exploded ? 'primary' : 'secondary'}
                onClick={() => setExploded((v) => !v)}
              >
                {ar.explorer3d.explodedLabel}
              </Button>
              <Button
                variant={insideView ? 'primary' : 'secondary'}
                onClick={toggleInsideView}
              >
                {insideView ? ar.explorer3d.outerViewLabel : ar.explorer3d.insideViewLabel}
              </Button>
              {insideView && (
                <p className="w-full rounded-lg border border-accent/20 bg-accent/5 px-3 py-2 text-[11px] leading-relaxed text-ink-muted">
                  {ar.explorer3d.internalViewNote}
                </p>
              )}
              <span className="w-full text-[11px] text-ink-muted">{ar.explorer3d.dragHint}</span>
            </Card>
          )}
        </div>

        {/* Parts list + selected explanation */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-ink">{ar.explorer3d.partsTitle}</h2>
            <Badge variant="draft">{ar.legal.aiDraftBadge}</Badge>
          </div>
          <div className="space-y-1.5">
            {activeParts.map((part) => (
              <button
                key={part.id}
                type="button"
                onClick={() => setSelectedPartId(part.id)}
                className={`flex min-h-12 w-full items-center justify-between rounded-xl border px-3 py-2 text-start text-xs font-semibold ${
                  part.id === selectedPart.id
                    ? 'border-accent bg-accent/15 text-ink'
                    : 'border-line bg-surface-alt text-ink-muted hover:text-ink'
                }`}
              >
                <span>{locale === 'en' ? part.labelEn : part.labelAr}</span>
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: part.color }}
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-line bg-surface-alt p-3">
            <p className="text-xs text-accent">{ar.explorer3d.selectedPartLabel}</p>
            <p className="mt-0.5 text-sm font-bold text-ink">
              {locale === 'en' ? selectedPart.labelEn : selectedPart.labelAr}
            </p>
            {locale === 'ar' && (
              <p className="text-xs text-ink-muted"><BdiLtr>{selectedPart.labelEn}</BdiLtr></p>
            )}
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              {locale === 'en' ? selectedPart.descEn : selectedPart.descAr}
            </p>
          </div>
          <p className="text-[11px] leading-relaxed text-ink-muted">
            {locale === 'en' ? model.summaryEn : model.summaryAr}
          </p>
        </Card>
      </div>
    </div>
  );
}
