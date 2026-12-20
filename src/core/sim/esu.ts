export type EsuMode = 'monopolar' | 'bipolar';
export type EsuWaveform = 'cut' | 'blend1' | 'blend2' | 'blend3' | 'coag';

export interface EsuParams {
  mode: EsuMode;
  waveform: EsuWaveform;
  powerSettingW: number; // 1..300 (monopolar) or 1..70 (bipolar)
  loadOhms: number; // 50..2000 Ohm (typical 300 Ohm)
  remGood: boolean; // Return Electrode Monitoring (dual-pad contact)
  active: boolean; // RF output pedal active
  analyzerMode: boolean; // ESU Analyzer simulated test-bench view
}

export interface EsuMetrics {
  dutyCyclePct: number;
  crestFactor: number;
  deliveredPowerW: number;
  vRms: number;
  vPeak: number;
  iRmsMa: number;
  remAlarm: boolean;
  outputBlocked: boolean;
  analyzerPass: boolean;
  tissueEffectAr: string;
}

export const DEFAULT_ESU_PARAMS: EsuParams = {
  mode: 'monopolar',
  waveform: 'cut',
  powerSettingW: 60,
  loadOhms: 300,
  remGood: true,
  active: true,
  analyzerMode: false,
};

const WAVEFORM_SPECS: Record<
  EsuWaveform,
  { dutyCyclePct: number; crestFactor: number; effectAr: string }
> = {
  cut: {
    dutyCyclePct: 100,
    crestFactor: 1.41,
    effectAr: 'تبخير خلوي نظيف وقطع سريع بأقل انتشار حراري جانبي (Pure Cut)',
  },
  blend1: {
    dutyCyclePct: 50,
    crestFactor: 2.2,
    effectAr: 'قطع مع إرقاء دموي خفيف (Blend 1 — 50% دورة عمل)',
  },
  blend2: {
    dutyCyclePct: 40,
    crestFactor: 2.8,
    effectAr: 'توازن بين القطع والإرقاء الدموي (Blend 2 — 40% دورة عمل)',
  },
  blend3: {
    dutyCyclePct: 25,
    crestFactor: 3.6,
    effectAr: 'إرقاء دموي أعلى مع قطع أبطأ (Blend 3 — 25% دورة عمل)',
  },
  coag: {
    dutyCyclePct: 6,
    crestFactor: 6.5,
    effectAr: 'تخثير وإرقاء بجهد ذروي مرتفع ونبضات متقطعة (Coag / Fulguration)',
  },
};

export function getMaxPowerForMode(mode: EsuMode): number {
  return mode === 'bipolar' ? 70 : 300;
}

/**
 * Pure educational ESU electrical output & analyzer calculation.
 */
export function computeEsuMetrics(params: EsuParams): EsuMetrics {
  const spec = WAVEFORM_SPECS[params.waveform];
  const remAlarm = params.mode === 'monopolar' && !params.remGood;
  const outputBlocked = remAlarm || !params.active;

  const clampedSet = Math.max(1, Math.min(getMaxPowerForMode(params.mode), params.powerSettingW));
  const safeLoad = Math.max(50, Math.min(2000, params.loadOhms));

  // Simplified realistic ESU load curve: peak regulation around 200-500 Ohm, roll-off at extremes
  const nominalLoad = params.mode === 'bipolar' ? 100 : 300;
  const ratio = safeLoad / nominalLoad;
  const loadEfficiency =
    ratio < 0.35
      ? Math.max(0.55, ratio / 0.35)
      : ratio > 3.5
        ? Math.max(0.45, 3.5 / ratio)
        : 1;

  const deliveredPowerW = outputBlocked ? 0 : Number((clampedSet * loadEfficiency).toFixed(1));
  const vRms = outputBlocked ? 0 : Number(Math.sqrt(deliveredPowerW * safeLoad).toFixed(1));
  const iRmsA = outputBlocked ? 0 : Math.sqrt(deliveredPowerW / safeLoad);
  const iRmsMa = Number((iRmsA * 1000).toFixed(0));
  const vPeak = Number((vRms * spec.crestFactor).toFixed(0));

  // Educational ESU Analyzer tolerance check (±20% at nominal load)
  const deviation = Math.abs(deliveredPowerW - clampedSet) / clampedSet;
  const analyzerPass = !remAlarm && (!params.active || deviation <= 0.2);

  return {
    dutyCyclePct: spec.dutyCyclePct,
    crestFactor: spec.crestFactor,
    deliveredPowerW,
    vRms,
    vPeak,
    iRmsMa,
    remAlarm,
    outputBlocked,
    analyzerPass,
    tissueEffectAr: spec.effectAr,
  };
}

/**
 * Samples normalized RF burst envelope (-1..+1) for oscilloscope visualization.
 * `phase` is in [0, 1) across one modulation cycle.
 */
export function sampleEsuWaveform(
  phase: number,
  params: EsuParams,
  precomputedMetrics?: EsuMetrics,
): number {
  const metrics = precomputedMetrics ?? computeEsuMetrics(params);
  if (metrics.outputBlocked) return 0;

  const p = ((phase % 1) + 1) % 1;
  const duty = metrics.dutyCyclePct / 100;
  const carrierCycles = params.waveform === 'coag' ? 60 : 26;
  const carrier = Math.sin(2 * Math.PI * carrierCycles * p);

  if (params.waveform === 'cut') {
    return 0.72 * carrier;
  }

  if (params.waveform === 'coag') {
    // High-voltage damped burst strictly within the 6% duty cycle window
    if (p > duty) return 0;
    const decay = Math.exp(-(p / duty) * 2.5);
    return 0.98 * decay * carrier;
  }

  // Blend modes: gated bursts proportional to duty cycle
  if (p > duty) return 0;
  const edgeFade = p > duty - 0.02 ? (duty - p) / 0.02 : 1;
  return 0.82 * edgeFade * carrier;
}
