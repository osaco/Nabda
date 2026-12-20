export type EcgRhythm = 'normal' | 'tachy' | 'brady' | 'afib' | 'vfib' | 'asystole';

export type MonitorFault =
  | 'none'
  | 'lead-off'
  | 'mains-50hz'
  | 'motion-artifact'
  | 'low-perfusion'
  | 'spo2-probe-off';

export interface MonitorParams {
  rhythm: EcgRhythm;
  hr: number; // bpm (30 - 220)
  spo2: number; // % (50 - 100)
  rr: number; // breaths/min (4 - 45)
  sys: number; // mmHg
  dia: number; // mmHg
  fault: MonitorFault;
  mainsFreqHz?: 50 | 60;
}

export interface MonitorSample {
  ecg: number; // normalized roughly -0.6 .. +1.4
  pleth: number; // normalized 0 .. 1.0
  resp: number; // normalized -1.0 .. +1.0
}

export const DEFAULT_MONITOR_PARAMS: MonitorParams = {
  rhythm: 'normal',
  hr: 75,
  spo2: 98,
  rr: 16,
  sys: 120,
  dia: 80,
  fault: 'none',
  mainsFreqHz: 50,
};

export const RHYTHM_PRESETS: Record<EcgRhythm, { hr: number; spo2: number; rr: number }> = {
  normal: { hr: 75, spo2: 98, rr: 16 },
  tachy: { hr: 145, spo2: 96, rr: 24 },
  brady: { hr: 42, spo2: 95, rr: 12 },
  afib: { hr: 112, spo2: 94, rr: 20 },
  vfib: { hr: 0, spo2: 68, rr: 6 },
  asystole: { hr: 0, spo2: 60, rr: 4 },
};

function gaussian(x: number, mu: number, sigma: number, amp: number): number {
  const z = (x - mu) / sigma;
  return amp * Math.exp(-0.5 * z * z);
}

/**
 * Deterministic pseudo-noise from continuous time (no Math.random jitter between frames).
 */
function smoothNoise(t: number): number {
  return (
    0.45 * Math.sin(2 * Math.PI * 1.7 * t) +
    0.35 * Math.sin(2 * Math.PI * 4.3 * t + 1.1) +
    0.2 * Math.sin(2 * Math.PI * 7.9 * t + 2.4)
  );
}

/**
 * Computes effective heart rate displayed on monitor given rhythm & fault.
 */
export function getDisplayedHr(params: MonitorParams): number | null {
  if (params.fault === 'lead-off') return null;
  if (params.rhythm === 'asystole' || params.rhythm === 'vfib') return 0;
  return Math.round(params.hr);
}

export function getDisplayedSpo2(params: MonitorParams): number | null {
  if (params.fault === 'spo2-probe-off') return null;
  if (params.rhythm === 'asystole' || params.rhythm === 'vfib') {
    return Math.min(params.spo2, 70);
  }
  return Math.round(params.spo2);
}

export function getDisplayedRr(params: MonitorParams): number | null {
  if (params.fault === 'lead-off') return null;
  return Math.round(params.rr);
}

export function computeMap(sys: number, dia: number): number {
  return Math.round(dia + (sys - dia) / 3);
}

/**
 * Pure deterministic ECG Lead II sample at time `tSec` (seconds).
 */
export const PULSE_TRANSIT_TIME_SEC = 0.2;
export const SIM_SAMPLE_RATE_HZ = 500;

export function warpCardiacTime(tSec: number, rhythm: EcgRhythm): number {
  if (rhythm !== 'afib') return tSec;
  // Max |d(mod)/dt| = 2*pi*(0.65*0.07 + 1.15*0.04) ~= 0.575 => d(warpedT)/dt >= 0.425 > 0.2 everywhere
  return (
    tSec +
    0.07 * Math.sin(2 * Math.PI * 0.65 * tSec) +
    0.04 * Math.sin(2 * Math.PI * 1.15 * tSec)
  );
}

function frac(x: number): number {
  return ((x % 1) + 1) % 1;
}

export function sampleEcg(tSec: number, params: MonitorParams): number {
  if (params.fault === 'lead-off') {
    return 0;
  }

  let value = 0;

  if (params.rhythm === 'asystole') {
    value = 0.015 * Math.sin(2 * Math.PI * 0.4 * tSec);
  } else if (params.rhythm === 'vfib') {
    value =
      0.42 * Math.sin(2 * Math.PI * 4.8 * tSec) +
      0.28 * Math.sin(2 * Math.PI * 6.9 * tSec + 0.8) +
      0.18 * Math.sin(2 * Math.PI * 3.1 * tSec + 2.1);
  } else {
    const safeHr = Math.max(25, Math.min(240, params.hr));
    const period = 60 / safeHr;

    const effectiveT = warpCardiacTime(tSec, params.rhythm);
    const phase = frac(effectiveT / period);

    const pWave = params.rhythm === 'afib' ? 0 : gaussian(phase, 0.16, 0.028, 0.14);
    const qWave = gaussian(phase, 0.275, 0.009, -0.14);
    const rWave = gaussian(phase, 0.3, 0.011, 1.18);
    const sWave = gaussian(phase, 0.325, 0.011, -0.26);
    const tWave = gaussian(phase, 0.52, 0.05, 0.28);

    value = pWave + qWave + rWave + sWave + tWave;

    if (params.rhythm === 'afib') {
      value += 0.06 * Math.sin(2 * Math.PI * 6.5 * tSec) + 0.04 * Math.sin(2 * Math.PI * 9.2 * tSec);
    }
  }

  if (params.fault === 'mains-50hz') {
    const mainsHz = params.mainsFreqHz ?? 50;
    value += 0.24 * Math.sin(2 * Math.PI * mainsHz * tSec);
  } else if (params.fault === 'motion-artifact') {
    value += 0.35 * Math.sin(2 * Math.PI * 0.7 * tSec) + 0.18 * smoothNoise(tSec);
  }

  return value;
}

/**
 * Pure deterministic SpO2 Photoplethysmograph (Pleth) sample at `tSec`.
 */
export function samplePleth(tSec: number, params: MonitorParams): number {
  if (params.fault === 'spo2-probe-off') return 0;
  if (params.rhythm === 'asystole' || params.rhythm === 'vfib') {
    return 0.04 * Math.sin(2 * Math.PI * 1.2 * tSec);
  }

  const safeHr = Math.max(25, Math.min(240, params.hr));
  const period = 60 / safeHr;
  // Align systolic peak (phase 0.22) to arrive PULSE_TRANSIT_TIME_SEC (200 ms) after R peak (phase 0.30)
  const effectiveT = warpCardiacTime(tSec, params.rhythm);
  const phase = frac((effectiveT - 0.3 * period - PULSE_TRANSIT_TIME_SEC) / period + 0.22);

  // Systolic upstroke peak + dicrotic notch + diastolic runoff
  const systolic = gaussian(phase, 0.22, 0.085, 0.92);
  const diastolic = gaussian(phase, 0.48, 0.11, 0.36);
  let value = systolic + diastolic;

  if (params.fault === 'low-perfusion') {
    value *= 0.22;
  } else if (params.fault === 'motion-artifact') {
    value += 0.28 * smoothNoise(tSec * 1.6);
  }

  return Math.max(-0.2, Math.min(1.3, value));
}

/**
 * Pure deterministic Thoracic Impedance Respiration sample at `tSec`.
 */
export function sampleResp(tSec: number, params: MonitorParams): number {
  if (params.fault === 'lead-off') return 0;
  const safeRr = Math.max(2, Math.min(60, params.rr));
  const freq = safeRr / 60;
  let value = 0.75 * Math.sin(2 * Math.PI * freq * tSec);
  if (params.fault === 'motion-artifact') {
    value += 0.25 * smoothNoise(tSec);
  }
  return value;
}

export function sampleMonitor(tSec: number, params: MonitorParams): MonitorSample {
  return {
    ecg: sampleEcg(tSec, params),
    pleth: samplePleth(tSec, params),
    resp: sampleResp(tSec, params),
  };
}

export interface ColumnEnvelope {
  ecgMin: number;
  ecgMax: number;
  ecgLast: number;
  plethLast: number;
  respLast: number;
}

/**
 * Decouples simulation from display FPS by sampling at a fixed virtual rate (default 500 Hz)
 * and computing the min/max envelope per pixel column to prevent aliasing of R-waves and 50/60 Hz hum.
 */
export function sampleColumnEnvelope(
  startSec: number,
  endSec: number,
  params: MonitorParams,
  sampleRateHz = SIM_SAMPLE_RATE_HZ,
): ColumnEnvelope {
  const dt = 1 / sampleRateHz;
  let ecgMin = Infinity;
  let ecgMax = -Infinity;
  let ecgLast = 0;

  const steps = Math.max(1, Math.ceil((endSec - startSec) / dt));
  const stepDt = (endSec - startSec) / steps;
  for (let i = 1; i <= steps; i += 1) {
    const t = startSec + i * stepDt;
    const v = sampleEcg(t, params);
    if (v < ecgMin) ecgMin = v;
    if (v > ecgMax) ecgMax = v;
    ecgLast = v;
  }

  return {
    ecgMin,
    ecgMax,
    ecgLast,
    plethLast: samplePleth(endSec, params),
    respLast: sampleResp(endSec, params),
  };
}
