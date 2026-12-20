import {
  DEFAULT_ALARM_LIMITS,
  evaluateAlarms,
  getHighestPriority,
  playAlarmBurst,
  resetSharedAudioContextForTest,
  resumeAlarmAudio,
} from '@/core/sim/alarms';
import {
  applyScenarioOption,
  createScenarioSession,
  submitScenarioDiagnosis,
} from '@/core/sim/scenarioEngine';
import type { Scenario } from '@/core/schemas/content';
import { computeEsuMetrics, DEFAULT_ESU_PARAMS, sampleEsuWaveform } from '@/core/sim/esu';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MONITOR_PARAMS,
  PULSE_TRANSIT_TIME_SEC,
  SIM_SAMPLE_RATE_HZ,
  sampleEcg,
  samplePleth,
  warpCardiacTime,
} from '@/core/sim/patientMonitor';

describe('Virtual Lab Simulators', () => {
  it('D1 — aligns Pleth systolic peak within ±15 ms of PTT after ECG R-wave across 40, 75, 150, 200 bpm', () => {
    const dt = 0.001; // 1 ms resolution
    for (const hr of [40, 75, 150, 200]) {
      const period = 60 / hr;
      const params = { ...DEFAULT_MONITOR_PARAMS, rhythm: 'normal' as const, hr };

      // Find R-wave peak in the second beat [period, 2 * period)
      let rPeakT = period;
      let rPeakVal = -Infinity;
      for (let t = period; t < 2 * period; t += dt) {
        const v = sampleEcg(t, params);
        if (v > rPeakVal) {
          rPeakVal = v;
          rPeakT = t;
        }
      }

      // Find Pleth systolic peak in [rPeakT, rPeakT + period)
      let plethPeakT = rPeakT;
      let plethPeakVal = -Infinity;
      for (let t = rPeakT; t < rPeakT + period; t += dt) {
        const v = samplePleth(t, params);
        if (v > plethPeakVal) {
          plethPeakVal = v;
          plethPeakT = t;
        }
      }

      const delay = plethPeakT - rPeakT;
      expect(Math.abs(delay - PULSE_TRANSIT_TIME_SEC)).toBeLessThanOrEqual(0.015);
    }
  });

  it('D2 — keeps AFib warped cardiac time strictly monotonic with d(warpedT)/dt > 0.2 everywhere', () => {
    const dt = 0.005;
    let prev = warpCardiacTime(0, 'afib');
    for (let t = dt; t <= 20; t += dt) {
      const curr = warpCardiacTime(t, 'afib');
      const derivative = (curr - prev) / dt;
      expect(derivative).toBeGreaterThan(0.2);
      prev = curr;
    }
  });

  it('D3 — preserves dominant 50 Hz and 60 Hz mains interference frequency when sampled at 500 Hz', () => {
    const fs = SIM_SAMPLE_RATE_HZ;
    const N = fs; // 1 second -> 1 Hz DFT bin resolution

    const findDominantFreq = (mainsFreqHz: 50 | 60): number => {
      const cleanParams = { ...DEFAULT_MONITOR_PARAMS, fault: 'none' as const };
      const noisyParams = { ...DEFAULT_MONITOR_PARAMS, fault: 'mains-50hz' as const, mainsFreqHz };
      const diff: number[] = [];
      for (let n = 0; n < N; n += 1) {
        const t = n / fs;
        diff.push(sampleEcg(t, noisyParams) - sampleEcg(t, cleanParams));
      }
      let bestK = 0;
      let bestMag = -1;
      for (let k = 1; k <= 120; k += 1) {
        let re = 0;
        let im = 0;
        for (let n = 0; n < N; n += 1) {
          const angle = (-2 * Math.PI * k * n) / N;
          re += diff[n]! * Math.cos(angle);
          im += diff[n]! * Math.sin(angle);
        }
        const mag = Math.hypot(re, im);
        if (mag > bestMag) {
          bestMag = mag;
          bestK = k;
        }
      }
      return bestK;
    };

    expect(findDominantFreq(50)).toBe(50);
    expect(findDominantFreq(60)).toBe(60);
  });

  it('D4 — PatientMonitorSim redraws grid in sweep strip, uses frameInterval - 1, and scales by devicePixelRatio', () => {
    const src = readFileSync(
      path.resolve(process.cwd(), 'src/features/lab/PatientMonitorSim.tsx'),
      'utf8',
    );
    expect(src).toContain('devicePixelRatio');
    expect(src).toContain('setTransform(dpr');
    expect(src).toContain('frameInterval - 1');
    expect(src).toContain('drawGridStrip(drawX');
  });

  it('D5 — matches ESU coag burst width to 6% duty cycle and supports precomputed metrics', () => {
    const coagParams = { ...DEFAULT_ESU_PARAMS, waveform: 'coag' as const, active: true, remGood: true };
    const metrics = computeEsuMetrics(coagParams);
    expect(metrics.dutyCyclePct).toBe(6);

    // Strictly zero outside the 6% duty cycle window
    for (let p = 0.065; p < 1; p += 0.02) {
      expect(sampleEsuWaveform(p, coagParams, metrics)).toBe(0);
    }

    // Non-zero energy inside the 6% duty window
    let maxInWindow = 0;
    for (let p = 0; p <= 0.06; p += 0.002) {
      maxInWindow = Math.max(maxInWindow, Math.abs(sampleEsuWaveform(p, coagParams, metrics)));
    }
    expect(maxInWindow).toBeGreaterThan(0.2);

    // Blocked when REM alarm active
    const blockedParams = { ...coagParams, remGood: false };
    const blockedMetrics = computeEsuMetrics(blockedParams);
    expect(blockedMetrics.outputBlocked).toBe(true);
    expect(sampleEsuWaveform(0.01, blockedParams, blockedMetrics)).toBe(0);
  });

  it('D6 — reuses a lazy singleton AudioContext, calls resume() on gesture, and marks alarm banner aria-live=assertive', () => {
    resetSharedAudioContextForTest();
    let ctorCalls = 0;
    let resumeCalls = 0;
    const origAudioCtx = (window as unknown as { AudioContext?: unknown }).AudioContext;

    class MockAudioContext {
      state = 'suspended';
      currentTime = 0;
      destination = {};
      constructor() {
        ctorCalls += 1;
      }
      resume() {
        resumeCalls += 1;
        this.state = 'running';
        return Promise.resolve();
      }
      createOscillator() {
        return {
          type: 'sine',
          frequency: { setValueAtTime: () => {} },
          connect: () => {},
          start: () => {},
          stop: () => {},
        };
      }
      createGain() {
        return {
          gain: {
            setValueAtTime: () => {},
            linearRampToValueAtTime: () => {},
            exponentialRampToValueAtTime: () => {},
          },
          connect: () => {},
        };
      }
    }

    (window as unknown as { AudioContext?: unknown }).AudioContext = MockAudioContext;
    try {
      resumeAlarmAudio();
      playAlarmBurst('high');
      playAlarmBurst('medium');
      expect(ctorCalls).toBe(1);
      expect(resumeCalls).toBe(1);
    } finally {
      (window as unknown as { AudioContext?: unknown }).AudioContext = origAudioCtx;
      resetSharedAudioContextForTest();
    }

    const src = readFileSync(
      path.resolve(process.cwd(), 'src/features/lab/PatientMonitorSim.tsx'),
      'utf8',
    );
    expect(src).toContain('aria-live="assertive"');
  });

  it('E3 — evaluates all patient monitor alarm conditions and priorities accurately', () => {
    // Baseline normal -> no alarms
    const none = evaluateAlarms(DEFAULT_MONITOR_PARAMS, DEFAULT_ALARM_LIMITS);
    expect(none).toEqual([]);
    expect(getHighestPriority(none)).toBe('none');

    // Asystole -> high priority
    const asystole = evaluateAlarms(
      { ...DEFAULT_MONITOR_PARAMS, rhythm: 'asystole' },
      DEFAULT_ALARM_LIMITS,
    );
    expect(asystole.some((a) => a.code === 'ASYSTOLE' && a.priority === 'high')).toBe(true);
    expect(getHighestPriority(asystole)).toBe('high');

    // Lead off & SpO2 probe off -> medium priority
    const leadOff = evaluateAlarms(
      { ...DEFAULT_MONITOR_PARAMS, fault: 'lead-off' },
      DEFAULT_ALARM_LIMITS,
    );
    expect(leadOff.some((a) => a.code === 'ECG_LEAD_OFF' && a.priority === 'medium')).toBe(true);
    expect(getHighestPriority(leadOff)).toBe('medium');

    const probeOff = evaluateAlarms(
      { ...DEFAULT_MONITOR_PARAMS, fault: 'spo2-probe-off' },
      DEFAULT_ALARM_LIMITS,
    );
    expect(probeOff.some((a) => a.code === 'SPO2_PROBE_OFF' && a.priority === 'medium')).toBe(true);

    // HR high/low, SpO2 low, RR high/low escalation
    const tachy = evaluateAlarms({ ...DEFAULT_MONITOR_PARAMS, hr: 160 }, DEFAULT_ALARM_LIMITS);
    expect(tachy.some((a) => a.code === 'HR_HIGH' && a.priority === 'high')).toBe(true);

    const brady = evaluateAlarms({ ...DEFAULT_MONITOR_PARAMS, hr: 45 }, DEFAULT_ALARM_LIMITS);
    expect(brady.some((a) => a.code === 'HR_LOW' && a.priority === 'medium')).toBe(true);

    const hypox = evaluateAlarms({ ...DEFAULT_MONITOR_PARAMS, spo2: 82 }, DEFAULT_ALARM_LIMITS);
    expect(hypox.some((a) => a.code === 'SPO2_LOW' && a.priority === 'high')).toBe(true);

    const rrHigh = evaluateAlarms({ ...DEFAULT_MONITOR_PARAMS, rr: 34 }, DEFAULT_ALARM_LIMITS);
    expect(rrHigh.some((a) => a.code === 'RR_HIGH' && a.priority === 'medium')).toBe(true);

    const rrLow = evaluateAlarms({ ...DEFAULT_MONITOR_PARAMS, rr: 5 }, DEFAULT_ALARM_LIMITS);
    expect(rrLow.some((a) => a.code === 'RR_LOW' && a.priority === 'high')).toBe(true);
  });

  it('E3 — runs scenarioEngine transitions, cost tracking, invalid option guards, and diagnosis evaluation', () => {
    const scenario: Scenario = {
      id: 'sc-test',
      version: 1,
      reviewStatus: 'ai-draft',
      tags: [],
      sources: [{ title: 'Test Source', license: 'OWN' }],
      deviceId: 'patient-monitor',
      titleAr: 'سيناريو اختبار',
      reportAr: 'لا يوجد عرض إشارة',
      nodes: [
        {
          id: 'n1',
          promptAr: 'الخطوة الأولى',
          options: [
            { id: 'opt-a', labelAr: 'فحص الكابل', outcomeAr: 'الكابل سليم', cost: 2, nextNodeId: 'n2' },
          ],
        },
        {
          id: 'n2',
          promptAr: 'الخطوة الثانية',
          options: [
            { id: 'opt-b', labelAr: 'فحص المنصهر', outcomeAr: 'المنصهر محترق', cost: 3 },
          ],
        },
      ],
      diagnosisChoices: [
        { id: 'diag-ok', labelAr: 'منصهر تالف', correct: true },
        { id: 'diag-no', labelAr: 'لوحة أم تالفة', correct: false },
      ],
      explanationAr: 'المنصهر احترق بسبب زيادة التيار.',
    };

    let state = createScenarioSession(scenario);
    expect(state.currentNodeId).toBe('n1');
    expect(state.totalCost).toBe(0);

    // Unknown option is a no-op
    expect(applyScenarioOption(scenario, state, 'non-existent')).toBe(state);

    // Valid transitions accumulate cost
    state = applyScenarioOption(scenario, state, 'opt-a');
    expect(state.currentNodeId).toBe('n2');
    expect(state.totalCost).toBe(2);
    expect(state.logs).toHaveLength(1);

    state = applyScenarioOption(scenario, state, 'opt-b');
    expect(state.currentNodeId).toBeNull();
    expect(state.totalCost).toBe(5);
    expect(state.logs).toHaveLength(2);

    // Unknown diagnosis is a no-op
    expect(submitScenarioDiagnosis(scenario, state, 'unknown')).toBe(state);

    // Wrong diagnosis records isCorrect = false
    const wrong = submitScenarioDiagnosis(scenario, state, 'diag-no');
    expect(wrong.submitted).toBe(true);
    expect(wrong.isCorrect).toBe(false);

    // Correct diagnosis records isCorrect = true and locks further options
    const right = submitScenarioDiagnosis(scenario, state, 'diag-ok');
    expect(right.submitted).toBe(true);
    expect(right.isCorrect).toBe(true);
    expect(applyScenarioOption(scenario, right, 'opt-a')).toBe(right);
  });
});
