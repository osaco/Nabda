import {
  getDisplayedHr,
  getDisplayedRr,
  getDisplayedSpo2,
  type MonitorParams,
} from './patientMonitor';

export type AlarmPriority = 'none' | 'medium' | 'high';

export interface AlarmLimits {
  hrLow: number;
  hrHigh: number;
  spo2Low: number;
  rrLow: number;
  rrHigh: number;
}

export interface ActiveAlarm {
  code: string;
  priority: Exclude<AlarmPriority, 'none'>;
  messageAr: string;
}

export const DEFAULT_ALARM_LIMITS: AlarmLimits = {
  hrLow: 50,
  hrHigh: 120,
  spo2Low: 90,
  rrLow: 8,
  rrHigh: 30,
};

export function evaluateAlarms(params: MonitorParams, limits: AlarmLimits): ActiveAlarm[] {
  const alarms: ActiveAlarm[] = [];

  if (params.rhythm === 'asystole') {
    alarms.push({
      code: 'ASYSTOLE',
      priority: 'high',
      messageAr: 'توقف قلب (Asystole) — أولوية قصوى',
    });
  } else if (params.rhythm === 'vfib') {
    alarms.push({
      code: 'VFIB',
      priority: 'high',
      messageAr: 'رجفان بطيني (V-Fib) — أولوية قصوى',
    });
  }

  if (params.fault === 'lead-off') {
    alarms.push({
      code: 'ECG_LEAD_OFF',
      priority: 'medium',
      messageAr: 'انفصال قطب تخطيط القلب (ECG Lead Off)',
    });
  }

  if (params.fault === 'spo2-probe-off') {
    alarms.push({
      code: 'SPO2_PROBE_OFF',
      priority: 'medium',
      messageAr: 'انفصال حساس الأكسجة (SpO2 Probe Off)',
    });
  }

  const hr = getDisplayedHr(params);
  if (hr !== null && params.rhythm !== 'asystole' && params.rhythm !== 'vfib') {
    if (hr > limits.hrHigh) {
      alarms.push({
        code: 'HR_HIGH',
        priority: hr > 150 ? 'high' : 'medium',
        messageAr: `تسارع نبض القلب (${hr} bpm > ${limits.hrHigh})`,
      });
    } else if (hr < limits.hrLow) {
      alarms.push({
        code: 'HR_LOW',
        priority: hr < 40 ? 'high' : 'medium',
        messageAr: `تباطؤ نبض القلب (${hr} bpm < ${limits.hrLow})`,
      });
    }
  }

  const spo2 = getDisplayedSpo2(params);
  if (spo2 !== null && spo2 < limits.spo2Low) {
    alarms.push({
      code: 'SPO2_LOW',
      priority: spo2 < 85 ? 'high' : 'medium',
      messageAr: `انخفاض تشبّع الأكسجين (${spo2}% < ${limits.spo2Low}%)`,
    });
  }

  const rr = getDisplayedRr(params);
  if (rr !== null) {
    if (rr > limits.rrHigh) {
      alarms.push({
        code: 'RR_HIGH',
        priority: 'medium',
        messageAr: `تسارع التنفس (${rr} /دقيقة > ${limits.rrHigh})`,
      });
    } else if (rr < limits.rrLow) {
      alarms.push({
        code: 'RR_LOW',
        priority: rr <= 5 ? 'high' : 'medium',
        messageAr: `بطء التنفس (${rr} /دقيقة < ${limits.rrLow})`,
      });
    }
  }

  return alarms;
}

export function getHighestPriority(alarms: ActiveAlarm[]): AlarmPriority {
  if (alarms.some((a) => a.priority === 'high')) return 'high';
  if (alarms.some((a) => a.priority === 'medium')) return 'medium';
  return 'none';
}

/**
 * Plays a short educational approximation of IEC 60601-1-8 alarm tones via Web Audio API.
 * High priority: 3-note ascending/urgent pulse; Medium priority: 2-note chime.
 */
let sharedAudioCtx: AudioContext | null = null;

function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (sharedAudioCtx && sharedAudioCtx.state !== 'closed') {
    return sharedAudioCtx;
  }
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    sharedAudioCtx = new AudioCtx();
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

/** Resumes the shared AudioContext on the user's explicit audio-enable gesture. */
export function resumeAlarmAudio(): void {
  const ctx = getSharedAudioContext();
  if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
    void ctx.resume().catch(() => {});
  }
}

/** Test helper to reset singleton AudioContext between isolated test cases. */
export function resetSharedAudioContextForTest(): void {
  sharedAudioCtx = null;
}

export function playAlarmBurst(priority: Exclude<AlarmPriority, 'none'>): void {
  const ctx = getSharedAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      void ctx.resume().catch(() => {});
    }
    const notes = priority === 'high' ? [523.25, 659.25, 783.99] : [440, 523.25];
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.16);
      gain.gain.setValueAtTime(0.001, now + idx * 0.16);
      gain.gain.linearRampToValueAtTime(0.08, now + idx * 0.16 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.16);
      osc.stop(now + idx * 0.16 + 0.14);
    });
  } catch {
    // Ignore autoplay or headless audio restrictions silently
  }
}
