import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { ar } from '@/core/i18n/ar';
import { useLiteModeStore } from '@/core/litemode/store';
import {
  DEFAULT_ALARM_LIMITS,
  evaluateAlarms,
  getHighestPriority,
  playAlarmBurst,
  resumeAlarmAudio,
  type AlarmLimits,
} from '@/core/sim/alarms';
import {
  computeMap,
  DEFAULT_MONITOR_PARAMS,
  getDisplayedHr,
  getDisplayedRr,
  getDisplayedSpo2,
  RHYTHM_PRESETS,
  sampleColumnEnvelope,
  SIM_SAMPLE_RATE_HZ,
  type EcgRhythm,
  type MonitorFault,
  type MonitorParams,
} from '@/core/sim/patientMonitor';
import { Badge } from '@/ui/Badge';
import { BdiLtr } from '@/ui/BdiLtr';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { LabMicroTask } from './LabMicroTask';

const RHYTHM_OPTIONS: Array<{ id: EcgRhythm; label: string }> = [
  { id: 'normal', label: 'جيبي طبيعي (NSR)' },
  { id: 'tachy', label: 'تسارع جيبي (Tachycardia)' },
  { id: 'brady', label: 'تباطؤ جيبي (Bradycardia)' },
  { id: 'afib', label: 'رجفان أذيني (AFib)' },
  { id: 'vfib', label: 'رجفان بطيني (VFib)' },
  { id: 'asystole', label: 'توقف قلب (Asystole)' },
];

const FAULT_OPTIONS: Array<{ id: MonitorFault; label: string }> = [
  { id: 'none', label: 'بدون عطل (طبيعي)' },
  { id: 'lead-off', label: 'انفصال قطب ECG (Lead Off)' },
  { id: 'mains-50hz', label: 'تداخل كهرباء 50 Hz' },
  { id: 'motion-artifact', label: 'تشويش حركة المريض' },
  { id: 'low-perfusion', label: 'ضعف التروية الطرفية (SpO2)' },
  { id: 'spo2-probe-off', label: 'انفصال حساس SpO2' },
];

export function PatientMonitorSim() {
  const liteMode = useLiteModeStore((s) => s.liteMode);
  const [params, setParams] = useState<MonitorParams>(DEFAULT_MONITOR_PARAMS);
  const [limits, setLimits] = useState<AlarmLimits>(DEFAULT_ALARM_LIMITS);
  const [paused, setPaused] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [nibpNote, setNibpNote] = useState<string>('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const paramsRef = useRef<MonitorParams>(params);
  paramsRef.current = params;

  const alarms = useMemo(() => evaluateAlarms(params, limits), [params, limits]);
  const highestPriority = useMemo(() => getHighestPriority(alarms), [alarms]);

  // Periodic Web Audio alarm burst when user explicitly enables sound
  useEffect(() => {
    if (!soundEnabled || paused || highestPriority === 'none') return;
    playAlarmBurst(highestPriority);
    const intervalMs = highestPriority === 'high' ? 2800 : 4500;
    const id = window.setInterval(() => {
      playAlarmBurst(highestPriority);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [soundEnabled, paused, highestPriority]);

  // Canvas 2D sweep renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 640;
    const height = 250;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetFps = liteMode ? 30 : 60;
    const frameInterval = 1000 / targetFps;
    const sweepSpeedPxPerSec = 90;

    let rafId = 0;
    let lastTimestamp = performance.now();
    let simTimeSec = 0;
    let cursorX = 0;
    let prevY = { ecg: height * 0.22, pleth: height * 0.56, resp: height * 0.84 };

    const drawGridStrip = (xStart: number, stripWidth: number) => {
      const clampedX = Math.max(0, xStart);
      const clampedW = Math.min(width - clampedX, stripWidth);
      if (clampedW <= 0) return;
      ctx.fillStyle = '#03070B';
      ctx.fillRect(clampedX, 0, clampedW, height);
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.08)';
      ctx.lineWidth = 1;
      const firstGridX = Math.ceil(clampedX / 30) * 30;
      for (let x = firstGridX; x <= clampedX + clampedW; x += 30) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += 30) {
        ctx.beginPath();
        ctx.moveTo(clampedX, y);
        ctx.lineTo(clampedX + clampedW, y);
        ctx.stroke();
      }
    };

    drawGridStrip(0, width);

    const render = (now: number) => {
      rafId = window.requestAnimationFrame(render);
      if (paused) {
        lastTimestamp = now;
        return;
      }

      const elapsed = now - lastTimestamp;
      if (elapsed < frameInterval - 1) return;
      lastTimestamp = now;

      const dtSec = Math.min(0.08, elapsed / 1000);
      const dx = Math.max(1, dtSec * sweepSpeedPxPerSec);
      const steps = Math.max(1, Math.ceil(dx));
      const stepDt = dtSec / steps;
      const stepDx = dx / steps;

      for (let i = 0; i < steps; i += 1) {
        const prevTime = simTimeSec;
        simTimeSec += stepDt;
        const nextX = cursorX + stepDx;
        const wrapped = nextX >= width;
        const drawX = wrapped ? nextX - width : nextX;

        // Erase sweep bar ahead of cursor and restore grid lines inside strip
        drawGridStrip(drawX, 14);

        const env = sampleColumnEnvelope(prevTime, simTimeSec, paramsRef.current, SIM_SAMPLE_RATE_HZ);
        const ecgMinY = height * 0.24 - env.ecgMax * 34;
        const ecgMaxY = height * 0.24 - env.ecgMin * 34;
        const ecgY = height * 0.24 - env.ecgLast * 34;
        const plethY = height * 0.62 - env.plethLast * 38;
        const respY = height * 0.85 - env.respLast * 20;

        if (!wrapped) {
          ctx.lineWidth = 2;

          ctx.strokeStyle = '#22C55E';
          ctx.beginPath();
          ctx.moveTo(cursorX, prevY.ecg);
          ctx.lineTo(drawX, ecgMinY);
          ctx.lineTo(drawX, ecgMaxY);
          ctx.lineTo(drawX, ecgY);
          ctx.stroke();

          ctx.strokeStyle = '#38BDF8';
          ctx.beginPath();
          ctx.moveTo(cursorX, prevY.pleth);
          ctx.lineTo(drawX, plethY);
          ctx.stroke();

          ctx.strokeStyle = '#FACC15';
          ctx.beginPath();
          ctx.moveTo(cursorX, prevY.resp);
          ctx.lineTo(drawX, respY);
          ctx.stroke();
        }

        cursorX = drawX;
        prevY = { ecg: ecgY, pleth: plethY, resp: respY };
      }
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [liteMode, paused]);

  const displayedHr = getDisplayedHr(params);
  const displayedSpo2 = getDisplayedSpo2(params);
  const displayedRr = getDisplayedRr(params);
  const mapVal = computeMap(params.sys, params.dia);

  const handleRhythmChange = (rhythm: EcgRhythm) => {
    const preset = RHYTHM_PRESETS[rhythm];
    setParams((prev) => ({ ...prev, rhythm, hr: preset.hr, spo2: preset.spo2, rr: preset.rr }));
  };

  const handleMeasureNibp = () => {
    const sysDelta = params.rhythm === 'vfib' || params.rhythm === 'asystole' ? -45 : 0;
    const sys = Math.max(60, Math.min(200, params.sys + sysDelta));
    const dia = Math.max(35, Math.min(120, params.dia + Math.round(sysDelta * 0.6)));
    setParams((prev) => ({ ...prev, sys, dia }));
    setNibpNote(`تم القياس: ${sys}/${dia} mmHg (MAP ${computeMap(sys, dia)})`);
  };

  return (
    <div className="space-y-4">
      {/* Alarm status banner */}
      <div
        role="status"
        aria-live="assertive"
        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold ${
          highestPriority === 'high'
            ? 'border-danger/60 bg-danger/15 text-danger'
            : highestPriority === 'medium'
              ? 'border-warning/60 bg-warning/15 text-warning'
              : 'border-success/40 bg-success/10 text-success'
        }`}
      >
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {alarms.length > 0 ? alarms.map((a) => a.messageAr).join(' • ') : ar.lab.noActiveAlarms}
          </span>
        </div>
        <Badge variant={liteMode ? 'pulse' : 'clinical'}>
          {liteMode ? ar.lab.fpsLiteNote : ar.lab.fpsFullNote}
        </Badge>
      </div>

      {/* Monitor Screen + Vital Numerics */}
      <div className="grid gap-3 lg:grid-cols-[1fr_220px]">
        <div className="overflow-hidden rounded-2xl border border-line bg-[#03070B] p-2">
          <div className="mb-1 flex items-center justify-between px-2 text-xs text-slate-400">
            <span className="text-[#22C55E]">
              <BdiLtr>ECG II • 25 mm/s</BdiLtr>
            </span>
            <span className="text-[#38BDF8]">
              <BdiLtr>SpO2 Pleth</BdiLtr>
            </span>
            <span className="text-[#FACC15]">
              <BdiLtr>RESP Imp</BdiLtr>
            </span>
          </div>
          <canvas
            ref={canvasRef}
            width={640}
            height={250}
            role="img"
            className="h-[220px] w-full rounded-lg sm:h-[250px]"
            aria-label={ar.lab.monitorCanvasLabel}
            aria-describedby="monitor-live-summary"
          />
          <p id="monitor-live-summary" className="sr-only" aria-live="polite">
            {`الإيقاع: ${params.rhythm}. نبض القلب: ${displayedHr ?? 'غير مقروء'} نبضة/دقيقة. تشبع الأكسجين: ${displayedSpo2 ?? 'غير مقروء'}%. معدل التنفس: ${displayedRr} نفس/دقيقة. الضغط: ${params.sys}/${params.dia} mmHg (MAP ${mapVal}). ${alarms.length > 0 ? `الإنذارات النشطة: ${alarms.map((a) => a.messageAr).join('، ')}` : ar.lab.noActiveAlarms}`}
          </p>
        </div>

        {/* Numeric tiles */}
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
          <div className="rounded-xl border border-line bg-[#060D14] p-3">
            <div className="flex items-center justify-between text-xs text-[#22C55E]">
              <BdiLtr>HR (bpm)</BdiLtr>
              <span className="text-[11px] text-slate-400">
                <BdiLtr>
                  {limits.hrLow}-{limits.hrHigh}
                </BdiLtr>
              </span>
            </div>
            <div className="mt-1 text-3xl font-bold text-[#22C55E]" dir="ltr">
              {displayedHr === null ? '---' : displayedHr}
            </div>
          </div>

          <div className="rounded-xl border border-line bg-[#060D14] p-3">
            <div className="flex items-center justify-between text-xs text-[#38BDF8]">
              <BdiLtr>SpO2 (%)</BdiLtr>
              <span className="text-[11px] text-slate-400">
                <BdiLtr>&ge;{limits.spo2Low}%</BdiLtr>
              </span>
            </div>
            <div className="mt-1 text-3xl font-bold text-[#38BDF8]" dir="ltr">
              {displayedSpo2 === null ? '---' : `${displayedSpo2}%`}
            </div>
          </div>

          <div className="rounded-xl border border-line bg-[#060D14] p-3">
            <div className="flex items-center justify-between text-xs text-[#FACC15]">
              <BdiLtr>RESP (/min)</BdiLtr>
              <span className="text-[11px] text-slate-400">
                <BdiLtr>
                  {limits.rrLow}-{limits.rrHigh}
                </BdiLtr>
              </span>
            </div>
            <div className="mt-1 text-2xl font-bold text-[#FACC15]" dir="ltr">
              {displayedRr === null ? '---' : displayedRr}
            </div>
          </div>

          <div className="rounded-xl border border-line bg-[#060D14] p-3">
            <div className="flex items-center justify-between text-xs text-rose-400">
              <BdiLtr>NIBP (mmHg)</BdiLtr>
              <span className="text-[11px] text-slate-400">
                <BdiLtr>MAP {mapVal}</BdiLtr>
              </span>
            </div>
            <div className="mt-1 text-xl font-bold text-rose-300" dir="ltr">
              {params.sys}/{params.dia}
            </div>
          </div>
        </div>
      </div>

      {/* Action toolbar */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
        >
          {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          {paused ? ar.lab.resumeBtn : ar.lab.pauseBtn}
        </Button>

        <Button
          variant={soundEnabled ? 'primary' : 'secondary'}
          onClick={() => {
            setSoundEnabled((s) => {
              const next = !s;
              if (next) resumeAlarmAudio();
              return next;
            });
          }}
          aria-pressed={soundEnabled}
        >
          {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          {soundEnabled ? ar.lab.soundOnBtn : ar.lab.soundOffBtn}
        </Button>

        <Button variant="secondary" onClick={handleMeasureNibp}>
          {ar.lab.measureNibpBtn}
        </Button>

        <Button
          variant="ghost"
          onClick={() => {
            setParams(DEFAULT_MONITOR_PARAMS);
            setLimits(DEFAULT_ALARM_LIMITS);
            setNibpNote('');
          }}
        >
          <RotateCcw className="h-4 w-4" />
          {ar.lab.resetBtn}
        </Button>
      </div>

      {nibpNote && <p className="text-xs text-ink-muted">{nibpNote}</p>}

      {/* Controls Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-3">
          <div>
            <label htmlFor="monitor-rhythm" className="mb-1 block text-sm font-bold text-ink">
              {ar.lab.rhythmLabel}
            </label>
            <select
              id="monitor-rhythm"
              value={params.rhythm}
              onChange={(e) => handleRhythmChange(e.target.value as EcgRhythm)}
              className="min-h-12 w-full rounded-xl border border-line bg-surface-alt px-3 text-sm text-ink"
            >
              {RHYTHM_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="monitor-fault" className="mb-1 block text-sm font-bold text-ink">
              {ar.lab.faultLabel}
            </label>
            <select
              id="monitor-fault"
              value={params.fault}
              onChange={(e) => setParams((p) => ({ ...p, fault: e.target.value as MonitorFault }))}
              className="min-h-12 w-full rounded-xl border border-line bg-surface-alt px-3 text-sm text-ink"
            >
              {FAULT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {params.fault === 'mains-50hz' && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-alt px-3 py-2 text-xs">
              <span className="font-semibold text-ink">{ar.lab.mainsFreqLabel}</span>
              <div className="flex gap-1.5">
                {([50, 60] as const).map((hz) => (
                  <button
                    key={hz}
                    type="button"
                    onClick={() => setParams((p) => ({ ...p, mainsFreqHz: hz }))}
                    className={`rounded-lg px-2.5 py-1 font-bold ${
                      (params.mainsFreqHz ?? 50) === hz
                        ? 'bg-accent text-surface'
                        : 'bg-surface text-ink-muted'
                    }`}
                  >
                    <BdiLtr>{hz} Hz</BdiLtr>
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <div>
            <div className="flex justify-between text-xs font-semibold text-ink">
              <span>معدل ضربات القلب (HR)</span>
              <BdiLtr>{params.hr} bpm</BdiLtr>
            </div>
            <input
              type="range"
              min={30}
              max={200}
              value={params.hr}
              onChange={(e) => setParams((p) => ({ ...p, hr: Number(e.target.value) }))}
              className="mt-1 h-2 w-full accent-accent"
              aria-label="معدل ضربات القلب"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-ink">
              <span>تشبّع الأكسجين (SpO2)</span>
              <BdiLtr>{params.spo2}%</BdiLtr>
            </div>
            <input
              type="range"
              min={60}
              max={100}
              value={params.spo2}
              onChange={(e) => setParams((p) => ({ ...p, spo2: Number(e.target.value) }))}
              className="mt-1 h-2 w-full accent-info"
              aria-label="تشبع الأكسجين"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-ink">
              <span>معدل التنفس (RR)</span>
              <BdiLtr>{params.rr} /min</BdiLtr>
            </div>
            <input
              type="range"
              min={4}
              max={42}
              value={params.rr}
              onChange={(e) => setParams((p) => ({ ...p, rr: Number(e.target.value) }))}
              className="mt-1 h-2 w-full accent-warning"
              aria-label="معدل التنفس"
            />
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
            <label className="space-y-1">
              <span className="text-ink-muted">حد HR الأعلى</span>
              <input
                type="number"
                min={80}
                max={220}
                value={limits.hrHigh}
                onChange={(e) => setLimits((l) => ({ ...l, hrHigh: Number(e.target.value) || 120 }))}
                className="min-h-10 w-full rounded-lg border border-line bg-surface-alt px-2 text-ink"
              />
            </label>
            <label className="space-y-1">
              <span className="text-ink-muted">حد HR الأدنى</span>
              <input
                type="number"
                min={25}
                max={80}
                value={limits.hrLow}
                onChange={(e) => setLimits((l) => ({ ...l, hrLow: Number(e.target.value) || 50 }))}
                className="min-h-10 w-full rounded-lg border border-line bg-surface-alt px-2 text-ink"
              />
            </label>
            <label className="space-y-1">
              <span className="text-ink-muted">حد SpO2 الأدنى</span>
              <input
                type="number"
                min={70}
                max={98}
                value={limits.spo2Low}
                onChange={(e) => setLimits((l) => ({ ...l, spo2Low: Number(e.target.value) || 90 }))}
                className="min-h-10 w-full rounded-lg border border-line bg-surface-alt px-2 text-ink"
              />
            </label>
          </div>
        </Card>
      </div>
      <LabMicroTask task="monitor" />
    </div>
  );
}
