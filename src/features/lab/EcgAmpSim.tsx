import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useLiteModeStore } from '@/core/litemode/store';
import { DEFAULT_MONITOR_PARAMS, sampleEcg } from '@/core/sim/patientMonitor';
import { Badge } from '@/ui/Badge';
import { BdiLtr } from '@/ui/BdiLtr';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { LabMicroTask } from './LabMicroTask';
import { ar } from '@/core/i18n/ar';

interface EcgAmpParams {
  hr: number;
  gain: number;
  noisePct: number;
  mainsFreqHz: 50 | 60;
}

const DEFAULT_ECG_AMP: EcgAmpParams = {
  hr: 72,
  gain: 1,
  noisePct: 0,
  mainsFreqHz: 50,
};

export function EcgAmpSim() {
  const liteMode = useLiteModeStore((s) => s.liteMode);
  const [params, setParams] = useState<EcgAmpParams>(DEFAULT_ECG_AMP);
  const [paused, setPaused] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const paramsRef = useRef<EcgAmpParams>(params);
  paramsRef.current = params;

  const rrSec = (60 / params.hr).toFixed(2);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cssWidth = 640;
    const cssHeight = 230;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    let lastTime = 0;
    let simTime = 0;
    const frameInterval = liteMode ? 1000 / 15 : 1000 / 30;

    const draw = (now: number) => {
      rafId = window.requestAnimationFrame(draw);
      if (paused) {
        lastTime = now;
        return;
      }
      if (now - lastTime < frameInterval - 1) return;
      const dt = lastTime ? Math.min(0.1, (now - lastTime) / 1000) : 0.033;
      lastTime = now;
      simTime += dt;

      const p = paramsRef.current;
      const baseMonitor = {
        ...DEFAULT_MONITOR_PARAMS,
        hr: p.hr,
        rhythm: 'normal' as const,
        fault: 'none' as const,
        mainsFreqHz: p.mainsFreqHz,
      };

      // Clear & medical grid
      ctx.fillStyle = '#03070B';
      ctx.fillRect(0, 0, cssWidth, cssHeight);
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.09)';
      ctx.lineWidth = 1;
      for (let x = 0; x < cssWidth; x += 20) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, cssHeight);
        ctx.stroke();
      }
      for (let y = 0; y < cssHeight; y += 20) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(cssWidth, y);
        ctx.stroke();
      }

      // Divider between amplified output and raw input
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.beginPath();
      ctx.moveTo(0, cssHeight / 2);
      ctx.lineTo(cssWidth, cssHeight / 2);
      ctx.stroke();

      const windowSec = 4.0;
      const topMidY = cssHeight * 0.28;
      const botMidY = cssHeight * 0.78;
      const scale = 28;

      // Top trace: Amplified + 50/60Hz Noise
      ctx.strokeStyle = '#22C55E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x < cssWidth; x += 1) {
        const t = simTime + (x / cssWidth) * windowSec;
        const clean = sampleEcg(t, baseMonitor);
        const noise = (p.noisePct / 100) * 0.45 * Math.sin(2 * Math.PI * p.mainsFreqHz * t);
        const out = Math.max(-1.8, Math.min(1.8, clean * p.gain + noise));
        const y = topMidY - out * scale;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Bottom trace: Original Raw Input (1x, 0% noise)
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let x = 0; x < cssWidth; x += 1) {
        const t = simTime + (x / cssWidth) * windowSec;
        const clean = sampleEcg(t, baseMonitor);
        const y = botMidY - clean * scale;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [liteMode, paused]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 lg:grid-cols-[1fr_220px]">
        <div className="overflow-hidden rounded-2xl border border-line bg-[#03070B] p-2.5">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
            <span className="font-semibold text-[#22C55E]">
              <BdiLtr>
                {ar.lab.ecgOutputLabel} <BdiLtr>({params.gain}× + {params.noisePct}%)</BdiLtr>
              </BdiLtr>
            </span>
            <span className="font-semibold text-[#38BDF8]">
              <BdiLtr>{ar.lab.ecgRawInputLabel}</BdiLtr>
            </span>
          </div>
          <canvas
            ref={canvasRef}
            width={640}
            height={230}
            role="img"
            aria-label={ar.lab.ecgCanvasLabel}
            aria-describedby="ecg-amp-live-summary"
            className="h-[210px] w-full rounded-lg sm:h-[230px]"
          />
          <p id="ecg-amp-live-summary" className="sr-only" aria-live="polite">
            {`${ar.lab.ecgHeartRate}: ${params.hr} bpm. ${ar.lab.ecgRrInterval}: ${rrSec} s. ${ar.lab.ecgGain}: ${params.gain}x. ${ar.lab.ecgNoise}: ${params.noisePct}%.`}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
          <div className="rounded-xl border border-line bg-surface-alt p-3">
            <p className="text-xs text-ink-muted">{ar.lab.ecgHeartRate} (HR)</p>
            <p className="mt-1 text-2xl font-bold text-[#22C55E]" dir="ltr">
              {params.hr} <span className="text-xs font-normal">bpm</span>
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface-alt p-3">
            <p className="text-xs text-ink-muted">{ar.lab.ecgRrInterval} (R–R)</p>
            <p className="mt-1 text-2xl font-bold text-[#38BDF8]" dir="ltr">
              {rrSec} <span className="text-xs font-normal">s</span>
            </p>
          </div>
          <div className="col-span-2 flex flex-wrap gap-2 lg:col-span-1">
            <Button variant="secondary" onClick={() => setPaused((p) => !p)} className="flex-1">
              {paused ? (
                <Play className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Pause className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{paused ? ar.lab.resumeBtn : ar.lab.pauseBtn}</span>
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setParams(DEFAULT_ECG_AMP);
                setPaused(false);
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{ar.lab.resetBtn}</span>
            </Button>
          </div>
        </div>
      </div>

      <Card className="grid gap-4 md:grid-cols-3">
        <label className="block space-y-1">
          <span className="flex items-center justify-between text-sm font-semibold text-ink">
            <span>{ar.lab.ecgHeartRate}</span>
            <Badge variant="pulse">
              <BdiLtr>{params.hr} bpm</BdiLtr>
            </Badge>
          </span>
          <input
            type="range"
            min={45}
            max={145}
            step={1}
            value={params.hr}
            onChange={(e) => setParams((p) => ({ ...p, hr: Number(e.target.value) }))}
            className="w-full accent-pulse"
          />
        </label>

        <label className="block space-y-1">
          <span className="flex items-center justify-between text-sm font-semibold text-ink">
            <span>{ar.lab.ecgGain} (Gain)</span>
            <Badge variant="clinical">
              <BdiLtr>{params.gain}×</BdiLtr>
            </Badge>
          </span>
          <input
            type="range"
            min={0.5}
            max={2.5}
            step={0.25}
            value={params.gain}
            onChange={(e) => setParams((p) => ({ ...p, gain: Number(e.target.value) }))}
            className="w-full accent-pulse"
          />
        </label>

        <label className="block space-y-1">
          <span className="flex items-center justify-between text-sm font-semibold text-ink">
            <span>{ar.lab.ecgNoise} ({params.mainsFreqHz} Hz)</span>
            <Badge variant={params.noisePct > 40 ? 'alarm' : 'neutral'}>
              <BdiLtr>{params.noisePct}%</BdiLtr>
            </Badge>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={params.noisePct}
            onChange={(e) => setParams((p) => ({ ...p, noisePct: Number(e.target.value) }))}
            className="w-full accent-pulse"
          />
        </label>
      </Card>

      <LabMicroTask task="ecg" />
    </div>
  );
}
