import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import rawScenarios from '../content/scenarios/biomedical-scenarios.json';
import { ENGINEERING_CALCULATORS } from '@/core/calc/calculators';
import type { Scenario } from '@/core/schemas/content';
import { DEFAULT_ALARM_LIMITS, evaluateAlarms, getHighestPriority } from '@/core/sim/alarms';
import { computeEsuMetrics, DEFAULT_ESU_PARAMS, sampleEsuWaveform } from '@/core/sim/esu';
import {
  computeMap,
  DEFAULT_MONITOR_PARAMS,
  getDisplayedHr,
  sampleMonitor,
} from '@/core/sim/patientMonitor';
import {
  applyScenarioOption,
  createScenarioSession,
  submitScenarioDiagnosis,
} from '@/core/sim/scenarioEngine';
import { CalculatorsPage } from '@/features/calculators/CalculatorsPage';
import { LabPage } from '@/features/lab/LabPage';
import { TroubleshootingPage } from '@/features/troubleshooting/TroubleshootingPage';
import { BdiLtr } from '@/ui/BdiLtr';

const SCENARIOS = rawScenarios as Scenario[];

describe('Phase 3 — Virtual Lab, Calculators & Troubleshooting', () => {
  it('generates deterministic Patient Monitor signals and evaluates high-priority alarms', () => {
    const s1 = sampleMonitor(0.25, DEFAULT_MONITOR_PARAMS);
    const s2 = sampleMonitor(0.25, DEFAULT_MONITOR_PARAMS);
    expect(s1).toEqual(s2);
    expect(computeMap(120, 80)).toBe(93);

    const leadOffHr = getDisplayedHr({ ...DEFAULT_MONITOR_PARAMS, fault: 'lead-off' });
    expect(leadOffHr).toBeNull();

    const vfibAlarms = evaluateAlarms(
      { ...DEFAULT_MONITOR_PARAMS, rhythm: 'vfib', spo2: 68 },
      DEFAULT_ALARM_LIMITS,
    );
    expect(getHighestPriority(vfibAlarms)).toBe('high');
    expect(vfibAlarms.some((a) => a.code === 'VFIB')).toBe(true);
  });

  it('computes ESU metrics accurately and blocks monopolar output on REM alarm', () => {
    const normal = computeEsuMetrics(DEFAULT_ESU_PARAMS);
    expect(normal.deliveredPowerW).toBe(60);
    expect(normal.dutyCyclePct).toBe(100);
    expect(normal.remAlarm).toBe(false);
    expect(normal.outputBlocked).toBe(false);

    const blocked = computeEsuMetrics({ ...DEFAULT_ESU_PARAMS, remGood: false });
    expect(blocked.remAlarm).toBe(true);
    expect(blocked.outputBlocked).toBe(true);
    expect(blocked.deliveredPowerW).toBe(0);
    expect(sampleEsuWaveform(0.1, { ...DEFAULT_ESU_PARAMS, remGood: false })).toBe(0);
  });

  it('computes all 10 engineering calculators with Arabic steps', () => {
    expect(ENGINEERING_CALCULATORS).toHaveLength(10);
    for (const calc of ENGINEERING_CALCULATORS) {
      const defaults = Object.fromEntries(calc.fields.map((f) => [f.key, f.defaultValue]));
      const out = calc.compute(defaults);
      expect(out.primaryValue.length).toBeGreaterThan(0);
      expect(out.stepsAr.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('runs troubleshooting state machine and evaluates root-cause diagnosis', () => {
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(5);
    const spo2Scenario = SCENARIOS[0]!;
    let session = createScenarioSession(spo2Scenario);
    expect(session.currentNodeId).toBe('start');

    session = applyScenarioOption(spo2Scenario, session, 'check-led-finger');
    expect(session.totalCost).toBe(2);
    expect(session.currentNodeId).toBe('no-red-led');

    session = applyScenarioOption(spo2Scenario, session, 'test-known-good-probe');
    expect(session.totalCost).toBe(5);
    expect(session.currentNodeId).toBeNull();

    session = submitScenarioDiagnosis(spo2Scenario, session, 'broken-probe-cable');
    expect(session.submitted).toBe(true);
    expect(session.isCorrect).toBe(true);
  });

  it('renders LabPage with mandatory educational disclaimer and ESU tab switch', () => {
    render(
      <MemoryRouter>
        <LabPage />
      </MemoryRouter>,
    );
    expect(
      screen.getByText('للأغراض التعليمية فقط — لا يُستخدم كمرجع للتشغيل السريري الفعلي'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /جهاز الكي الجراحي/i }));
    expect(screen.getByText(/القدرة الخارجة الفعلية/i)).toBeInTheDocument();
  });

  it('renders CalculatorsPage and TroubleshootingPage interactively', () => {
    render(<CalculatorsPage />);
    expect(screen.getByText('الحاسبات الهندسية الطبية')).toBeInTheDocument();
    expect(screen.getByText('159.15 Hz')).toBeInTheDocument();

    render(<TroubleshootingPage />);
    expect(screen.getByText('انقطاع إشارة SpO2 في العناية المركزة')).toBeInTheDocument();
  });

  it('E2 — BdiLtr sets lang="en" and simulator canvases provide accessible live text summaries', () => {
    const { container } = render(<BdiLtr>SpO2 98%</BdiLtr>);
    const bdi = container.querySelector('bdi');
    expect(bdi).toHaveAttribute('dir', 'ltr');
    expect(bdi).toHaveAttribute('lang', 'en');

    const { container: labContainer } = render(
      <MemoryRouter>
        <LabPage />
      </MemoryRouter>,
    );
    const monitorCanvas = labContainer.querySelector('canvas');
    expect(monitorCanvas).toHaveAttribute('role', 'img');
    expect(monitorCanvas).toHaveAttribute('aria-label');
    expect(monitorCanvas).toHaveAttribute('aria-describedby', 'monitor-live-summary');
    const monitorSummary = labContainer.querySelector('#monitor-live-summary');
    expect(monitorSummary?.textContent).toContain('نبض القلب');

    fireEvent.click(screen.getByRole('tab', { name: /جهاز الكي الجراحي/i }));
    const esuCanvas = labContainer.querySelector('canvas');
    expect(esuCanvas).toHaveAttribute('role', 'img');
    expect(esuCanvas).toHaveAttribute('aria-label');
    expect(esuCanvas).toHaveAttribute('aria-describedby', 'esu-live-summary');
    const esuSummary = labContainer.querySelector('#esu-live-summary');
    expect(esuSummary?.textContent).toContain('القدرة الخارجة');
  });
});
