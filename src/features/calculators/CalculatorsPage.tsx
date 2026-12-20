import { useMemo, useState } from 'react';
import { Calculator, RotateCcw } from 'lucide-react';
import { ENGINEERING_CALCULATORS } from '@/core/calc/calculators';
import type { CalcPlotPoint, EngineeringCalculator } from '@/core/calc/types';
import { ar } from '@/core/i18n/ar';
import { Badge } from '@/ui/Badge';
import { BdiLtr } from '@/ui/BdiLtr';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';

function getInitialValues(calc: EngineeringCalculator): Record<string, number> {
  return Object.fromEntries(calc.fields.map((f) => [f.key, f.defaultValue]));
}

function MiniSvgPlot({
  titleAr,
  xLabel,
  yLabel,
  points,
}: {
  titleAr: string;
  xLabel: string;
  yLabel: string;
  points: CalcPlotPoint[];
}) {
  if (points.length < 2) return null;
  const w = 320;
  const h = 110;
  const pad = 16;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs) || 1;
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;

  const polyline = points
    .map((p) => {
      const px = pad + ((p.x - minX) / spanX) * (w - pad * 2);
      const py = h - pad - ((p.y - minY) / spanY) * (h - pad * 2);
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="rounded-xl border border-line bg-surface-alt p-3">
      <div className="mb-1 flex items-center justify-between text-xs text-ink-muted">
        <span>{titleAr}</span>
        <BdiLtr>
          {xLabel} ({yLabel})
        </BdiLtr>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-28 w-full" role="img" aria-label={titleAr}>
        <line x1={pad} y1={h - pad} x2={w - pad} y2={h - pad} stroke="currentColor" strokeOpacity="0.2" />
        <line x1={pad} y1={pad} x2={pad} y2={h - pad} stroke="currentColor" strokeOpacity="0.2" />
        <polyline
          fill="none"
          stroke="#2DD4BF"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polyline}
        />
      </svg>
    </div>
  );
}

export function CalculatorsPage() {
  const [selectedId, setSelectedId] = useState<string>(ENGINEERING_CALCULATORS[0]!.id);
  const [valuesByCalc, setValuesByCalc] = useState<Record<string, Record<string, number>>>(() =>
    Object.fromEntries(ENGINEERING_CALCULATORS.map((c) => [c.id, getInitialValues(c)])),
  );

  const activeCalc = useMemo(
    () => ENGINEERING_CALCULATORS.find((c) => c.id === selectedId) ?? ENGINEERING_CALCULATORS[0]!,
    [selectedId],
  );

  const currentValues = valuesByCalc[activeCalc.id] ?? getInitialValues(activeCalc);
  const output = useMemo(() => activeCalc.compute(currentValues), [activeCalc, currentValues]);

  const handleFieldChange = (key: string, nextVal: number) => {
    setValuesByCalc((prev) => ({
      ...prev,
      [activeCalc.id]: {
        ...(prev[activeCalc.id] ?? getInitialValues(activeCalc)),
        [key]: Number.isFinite(nextVal) ? nextVal : 0,
      },
    }));
  };

  const handleReset = () => {
    setValuesByCalc((prev) => ({
      ...prev,
      [activeCalc.id]: getInitialValues(activeCalc),
    }));
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-ink">{ar.calculators.title}</h1>
        <p className="mt-1 text-sm text-ink-muted">{ar.calculators.subtitle}</p>
      </div>

      {/* Calculator Picker Grid */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {ENGINEERING_CALCULATORS.map((calc, index) => {
          const isSelected = calc.id === activeCalc.id;
          return (
            <button
              key={calc.id}
              type="button"
              onClick={() => setSelectedId(calc.id)}
              className={`flex min-h-12 flex-col items-start justify-between rounded-xl border p-3 text-start transition-colors ${
                isSelected
                  ? 'border-accent bg-accent/15 text-ink'
                  : 'border-line bg-surface-alt text-ink-muted hover:border-accent/50 hover:text-ink'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-xs font-semibold text-accent">
                  {index + 1}. {calc.categoryAr}
                </span>
                {calc.needsReview && <Badge variant="draft">{ar.legal.needsReviewBadge}</Badge>}
              </div>
              <span className="mt-1 text-sm font-bold text-ink">{calc.titleAr}</span>
              <span className="text-xs text-ink-muted">
                <BdiLtr>{calc.titleEn}</BdiLtr>
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Calculator Workspace */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calculator className="h-5 w-5 text-accent" aria-hidden="true" />
              <h2 className="text-base font-bold text-ink">{ar.calculators.inputsTitle}</h2>
            </div>
            <Button variant="ghost" onClick={handleReset}>
              <RotateCcw className="h-4 w-4" />
              {ar.calculators.resetDefaults}
            </Button>
          </div>

          <div className="space-y-3">
            {activeCalc.fields.map((field) => (
              <label key={field.key} className="block space-y-1">
                <span className="flex items-center justify-between text-sm font-semibold text-ink">
                  <span>{field.labelAr}</span>
                  <BdiLtr className="text-xs text-ink-muted">{field.unit}</BdiLtr>
                </span>
                <input
                  type="number"
                  min={field.min}
                  step={field.step ?? 'any'}
                  value={currentValues[field.key] ?? field.defaultValue}
                  onChange={(e) => handleFieldChange(field.key, Number(e.target.value))}
                  className="min-h-12 w-full rounded-xl border border-line bg-surface-alt px-3 text-sm text-ink"
                />
              </label>
            ))}
          </div>

          <div className="rounded-xl border border-line bg-surface-alt p-3">
            <p className="text-xs text-ink-muted">{ar.calculators.formulaLabel}</p>
            <p className="mt-1 font-mono text-sm font-semibold text-info" dir="ltr">
              {output.formulaLtr}
            </p>
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="rounded-xl border border-accent/40 bg-accent/10 p-4">
            <p className="text-xs font-semibold text-ink-muted">{output.primaryLabelAr}</p>
            <p className="mt-1 text-2xl font-bold text-accent" dir="ltr">
              {output.primaryValue}
            </p>
            {output.secondary && output.secondary.length > 0 && (
              <div className="mt-3 grid gap-2 border-t border-accent/20 pt-2 sm:grid-cols-2">
                {output.secondary.map((item) => (
                  <div key={item.labelAr} className="text-xs">
                    <span className="block text-ink-muted">{item.labelAr}</span>
                    <span className="font-bold text-ink" dir="ltr">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {output.plot && <MiniSvgPlot {...output.plot} />}

          <div>
            <h3 className="text-sm font-bold text-ink">{ar.calculators.stepsTitle}</h3>
            <ol className="mt-2 list-decimal space-y-1.5 ps-5 text-sm text-ink-muted">
              {output.stepsAr.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>

          <div className="rounded-xl border border-info/30 bg-info/10 p-3 text-xs text-ink">
            <span className="font-bold text-info">{ar.calculators.noteTitle}: </span>
            {output.noteAr}
          </div>
        </Card>
      </div>
    </div>
  );
}
