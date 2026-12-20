import type { Scenario } from '@/core/schemas/content';

export interface ScenarioStepLog {
  nodeId: string;
  optionId: string;
  labelAr: string;
  outcomeAr: string;
  cost: number;
}

export interface ScenarioSessionState {
  scenarioId: string;
  currentNodeId: string | null;
  logs: ScenarioStepLog[];
  totalCost: number;
  selectedDiagnosisId: string | null;
  submitted: boolean;
  isCorrect: boolean | null;
}

export function createScenarioSession(scenario: Scenario): ScenarioSessionState {
  return {
    scenarioId: scenario.id,
    currentNodeId: scenario.nodes[0]?.id ?? null,
    logs: [],
    totalCost: 0,
    selectedDiagnosisId: null,
    submitted: false,
    isCorrect: null,
  };
}

export function applyScenarioOption(
  scenario: Scenario,
  state: ScenarioSessionState,
  optionId: string,
): ScenarioSessionState {
  if (state.submitted || !state.currentNodeId) return state;
  const node = scenario.nodes.find((n) => n.id === state.currentNodeId);
  if (!node) return state;
  const option = node.options.find((o) => o.id === optionId);
  if (!option) return state;

  const entry: ScenarioStepLog = {
    nodeId: node.id,
    optionId: option.id,
    labelAr: option.labelAr,
    outcomeAr: option.outcomeAr,
    cost: option.cost,
  };

  return {
    ...state,
    currentNodeId: option.nextNodeId ?? null,
    logs: [...state.logs, entry],
    totalCost: state.totalCost + option.cost,
  };
}

export function submitScenarioDiagnosis(
  scenario: Scenario,
  state: ScenarioSessionState,
  diagnosisId: string,
): ScenarioSessionState {
  const choice = scenario.diagnosisChoices.find((c) => c.id === diagnosisId);
  if (!choice) return state;

  return {
    ...state,
    selectedDiagnosisId: diagnosisId,
    submitted: true,
    isCorrect: choice.correct,
  };
}
