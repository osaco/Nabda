import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert, Zap } from 'lucide-react';
import { ar } from '@/core/i18n/ar';
import {
  computeEsuMetrics,
  DEFAULT_ESU_PARAMS,
  getMaxPowerForMode,
  sampleEsuWaveform,
  type EsuMode,
  type EsuParams,
  type EsuWaveform,
} from '@/core/sim/esu';
import { Badge } from '@/ui/Badge';
import { BdiLtr } from '@/ui/BdiLtr';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { LabMicroTask } from './LabMicroTask';

const WAVEFORMS: Array<{ id: EsuWaveform; label: string }> = [
  { id: 'cut', label: 'قطع نقي (Pure Cut — 100%)' },
  { id: 'blend1', label: 'مزيج 1 (Blend 1 — 50%)' },
  { id: 'blend2', label: 'مزيج 2 (Blend 2 — 40%)' },
  { id: 'blend3', label: 'مزيج 3 (Blend 3 — 25%)' },
  { id: 'coag', label: 'تخثير (Coag — 6%)' },
];

export function EsuSim() {
  const [params, setParams] = useState<EsuParams>(DEFAULT_ESU_PARAMS);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const metrics = useMemo(() => computeEsuMetrics(params), [params]);
  const maxPower = getMaxPowerForMode(params.mode);

  // Render crisp RF waveform oscilloscope on Canvas 2D whenever parameters change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const midY = h / 2;

    ctx.fillStyle = '#03070B';
    ctx.fillRect(0, 0, w, h);

    // Oscilloscope graticule
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Center axis
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(w, midY);
    ctx.stroke();

    // Waveform trace (3 modulation cycles across screen)
    const color =
      params.waveform === 'coag' ? '#38BDF8' : params.waveform === 'cut' ? '#FACC15' : '#2DD4BF';
    ctx.strokeStyle = metrics.outputBlocked ? '#EF4444' : color;
    ctx.lineWidth = 2;
    ctx.beginPath();

    const cyclesOnScreen = 3;
    for (let x = 0; x < w; x += 1) {
      const phase = ((x / w) * cyclesOnScreen) % 1;
      const sample = sampleEsuWaveform(phase, params, metrics);
      const y = midY - sample * (h * 0.42);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }, [params, metrics]);

  const handleModeChange = (mode: EsuMode) => {
    const nextMax = getMaxPowerForMode(mode);
    setParams((prev) => ({
      ...prev,
      mode,
      powerSettingW: Math.min(prev.powerSettingW, nextMax),
      loadOhms: mode === 'bipolar' ? 100 : 300,
    }));
  };

  return (
    <div className="space-y-4">
      {/* REM Alarm Banner */}
      {metrics.remAlarm && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-danger/60 bg-danger/15 px-3 py-2.5 text-sm font-bold text-danger"
        >
          <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{ar.lab.esuBlockedByRem}</span>
        </div>
      )}

      {/* Oscilloscope + Readouts */}
      <div className="grid gap-3 lg:grid-cols-[1fr_240px]">
        <div className="rounded-2xl border border-line bg-[#03070B] p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <span>
              راسم الإشارة الترددية (<BdiLtr>~450 kHz RF</BdiLtr>)
            </span>
            <Badge variant={metrics.outputBlocked ? 'alarm' : 'pulse'}>
              {metrics.outputBlocked ? 'الخرج متوقف' : `دورة العمل ${metrics.dutyCyclePct}%`}
            </Badge>
          </div>
          <canvas
            ref={canvasRef}
            width={640}
            height={210}
            role="img"
            className="h-[190px] w-full rounded-lg sm:h-[210px]"
            aria-label={ar.lab.esuCanvasLabel}
            aria-describedby="esu-live-summary"
          />
          <p id="esu-live-summary" className="sr-only" aria-live="polite">
            {`وضع الكي الجراحي: ${params.mode}. القدرة الخارجة: ${metrics.deliveredPowerW} واط. دورة العمل: ${metrics.dutyCyclePct}%. الجهد الفعّال: ${metrics.vRms} فولت، الذروة: ${metrics.vPeak} فولت. حالة الخرج: ${metrics.outputBlocked ? ar.lab.esuBlockedByRem : 'نشط'}.`}
          </p>
          <p className="mt-2 text-xs text-slate-300">{metrics.tissueEffectAr}</p>
        </div>

        {/* Metrics panel */}
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
          <div className="rounded-xl border border-line bg-surface-alt p-3">
            <p className="text-xs text-ink-muted">القدرة الخارجة الفعلية</p>
            <p className="mt-1 text-2xl font-bold text-accent" dir="ltr">
              {metrics.deliveredPowerW} W
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface-alt p-3">
            <p className="text-xs text-ink-muted">
              الجهد (<BdiLtr>Vrms / Vpeak</BdiLtr>)
            </p>
            <p className="mt-1 text-lg font-bold text-info" dir="ltr">
              {metrics.vRms} / {metrics.vPeak} V
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface-alt p-3">
            <p className="text-xs text-ink-muted">
              التيار الترددي (<BdiLtr>Irms</BdiLtr>)
            </p>
            <p className="mt-1 text-xl font-bold text-warning" dir="ltr">
              {metrics.iRmsMa} mA
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface-alt p-3">
            <p className="text-xs text-ink-muted">
              معامل القمة (<BdiLtr>Crest Factor</BdiLtr>)
            </p>
            <p className="mt-1 text-xl font-bold text-ink" dir="ltr">
              {metrics.crestFactor}
            </p>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-3">
          <div>
            <p className="mb-1.5 text-sm font-bold text-ink">{ar.lab.esuModeLabel}</p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant={params.mode === 'monopolar' ? 'primary' : 'secondary'}
                onClick={() => handleModeChange('monopolar')}
              >
                {ar.lab.esuMonopolar}
              </Button>
              <Button
                variant={params.mode === 'bipolar' ? 'primary' : 'secondary'}
                onClick={() => handleModeChange('bipolar')}
              >
                {ar.lab.esuBipolar}
              </Button>
            </div>
          </div>

          <div>
            <label htmlFor="esu-waveform" className="mb-1 block text-sm font-bold text-ink">
              {ar.lab.esuWaveformLabel}
            </label>
            <select
              id="esu-waveform"
              value={params.waveform}
              onChange={(e) => setParams((p) => ({ ...p, waveform: e.target.value as EsuWaveform }))}
              className="min-h-12 w-full rounded-xl border border-line bg-surface-alt px-3 text-sm text-ink"
            >
              {WAVEFORMS.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              variant={params.active ? 'danger' : 'primary'}
              onClick={() => setParams((p) => ({ ...p, active: !p.active }))}
            >
              <Zap className="h-4 w-4" />
              {params.active ? ar.lab.esuStopBtn : ar.lab.esuActivateBtn}
            </Button>
            <Button
              variant={params.analyzerMode ? 'primary' : 'secondary'}
              onClick={() => setParams((p) => ({ ...p, analyzerMode: !p.analyzerMode }))}
              aria-pressed={params.analyzerMode}
            >
              {ar.lab.esuAnalyzerToggle}
            </Button>
          </div>
        </Card>

        <Card className="space-y-3">
          <div>
            <div className="flex justify-between text-xs font-semibold text-ink">
              <span>{ar.lab.esuPowerLabel}</span>
              <BdiLtr>{params.powerSettingW} W</BdiLtr>
            </div>
            <input
              type="range"
              min={5}
              max={maxPower}
              step={5}
              value={params.powerSettingW}
              onChange={(e) => setParams((p) => ({ ...p, powerSettingW: Number(e.target.value) }))}
              className="mt-1 h-2 w-full accent-accent"
              aria-label="القدرة المضبوطة بالواط"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-ink">
              <span>{ar.lab.esuLoadLabel}</span>
              <BdiLtr>{params.loadOhms} Ω</BdiLtr>
            </div>
            <input
              type="range"
              min={50}
              max={1500}
              step={50}
              value={params.loadOhms}
              onChange={(e) => setParams((p) => ({ ...p, loadOhms: Number(e.target.value) }))}
              className="mt-1 h-2 w-full accent-info"
              aria-label="مقاومة الحمل بالأوم"
            />
          </div>

          {params.mode === 'monopolar' && (
            <div className="space-y-1.5 pt-1">
              <p className="text-xs font-semibold text-ink">{ar.lab.esuRemLabel}</p>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant={params.remGood ? 'primary' : 'secondary'}
                  onClick={() => setParams((p) => ({ ...p, remGood: true }))}
                >
                  {ar.lab.esuRemGood}
                </Button>
                <Button
                  variant={!params.remGood ? 'danger' : 'secondary'}
                  onClick={() => setParams((p) => ({ ...p, remGood: false }))}
                >
                  {ar.lab.esuRemLoose}
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* ESU Analyzer Mode Panel */}
      {params.analyzerMode && (
        <Card className="border-info/40 bg-info/5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-ink">
              وضع محلل الكي الجراحي (<BdiLtr>ESU Analyzer — Educational</BdiLtr>)
            </h3>
            <Badge variant={metrics.analyzerPass ? 'pulse' : 'alarm'}>
              {metrics.analyzerPass ? (
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> ضمن التفاوت (±20%)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <AlertTriangle className="h-3.5 w-3.5" /> خارج التفاوت أو إنذار REM
                </span>
              )}
            </Badge>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            <div className="rounded-lg bg-surface p-2.5">
              <p className="text-ink-muted">حمل الاختبار</p>
              <p className="font-bold text-ink" dir="ltr">
                {params.loadOhms} Ω
              </p>
            </div>
            <div className="rounded-lg bg-surface p-2.5">
              <p className="text-ink-muted">القدرة المضبوطة / المقاسة</p>
              <p className="font-bold text-ink" dir="ltr">
                {params.powerSettingW} W / {metrics.deliveredPowerW} W
              </p>
            </div>
            <div className="rounded-lg bg-surface p-2.5">
              <p className="text-ink-muted">تيار RF المقاس</p>
              <p className="font-bold text-ink" dir="ltr">
                {metrics.iRmsMa} mA
              </p>
            </div>
            <div className="rounded-lg bg-surface p-2.5">
              <p className="text-ink-muted">حالة عزل REM</p>
              <p className="font-bold text-ink">
                {params.mode === 'bipolar'
                  ? 'غير مطلوب (Bipolar)'
                  : params.remGood
                    ? 'سليم (< 135 Ω)'
                    : 'مفتوح / إنذار'}
              </p>
            </div>
          </div>
        </Card>
      )}
      <LabMicroTask task="esu" />
    </div>
  );
}
