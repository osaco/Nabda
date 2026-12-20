import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, RotateCcw, Wrench, XCircle } from 'lucide-react';
import rawScenarios from '../../../content/scenarios/biomedical-scenarios.json';
import { ar } from '@/core/i18n/ar';
import type { Scenario } from '@/core/schemas/content';
import {
  applyScenarioOption,
  createScenarioSession,
  submitScenarioDiagnosis,
  type ScenarioSessionState,
} from '@/core/sim/scenarioEngine';
import { Badge } from '@/ui/Badge';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { DisclaimerBanner } from '@/ui/DisclaimerBanner';

const SCENARIOS = rawScenarios as Scenario[];

export function TroubleshootingPage() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [session, setSession] = useState<ScenarioSessionState | null>(null);
  const [showDiagnosis, setShowDiagnosis] = useState(false);
  const [pickedDiagnosisId, setPickedDiagnosisId] = useState<string>('');
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  const activeScenario = useMemo(
    () => SCENARIOS.find((s) => s.id === activeId) ?? null,
    [activeId],
  );

  const startScenario = (scenario: Scenario) => {
    setActiveId(scenario.id);
    setSession(createScenarioSession(scenario));
    setShowDiagnosis(false);
    setPickedDiagnosisId('');
  };

  const handleChooseOption = (optionId: string) => {
    if (!activeScenario || !session) return;
    const next = applyScenarioOption(activeScenario, session, optionId);
    setSession(next);
    if (next.currentNodeId === null) {
      setShowDiagnosis(true);
    }
  };

  const handleSubmitDiagnosis = () => {
    if (!activeScenario || !session || !pickedDiagnosisId) return;
    const next = submitScenarioDiagnosis(activeScenario, session, pickedDiagnosisId);
    setSession(next);
    if (next.isCorrect && !completedIds.includes(activeScenario.id)) {
      setCompletedIds((prev) => [...prev, activeScenario.id]);
    }
  };

  if (!activeScenario || !session) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">{ar.troubleshooting.title}</h1>
          <p className="mt-1 text-sm text-ink-muted">{ar.troubleshooting.subtitle}</p>
        </div>

        <DisclaimerBanner />

        <div className="grid gap-3 md:grid-cols-2">
          {SCENARIOS.map((scn) => {
            const done = completedIds.includes(scn.id);
            return (
              <Card key={scn.id} className="flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="draft">{ar.legal.aiDraftBadge}</Badge>
                    {done && <Badge variant="pulse">{ar.troubleshooting.completedBadge}</Badge>}
                  </div>
                  <h2 className="text-base font-bold text-ink">{scn.titleAr}</h2>
                  <p className="text-sm text-ink-muted">{scn.reportAr}</p>
                </div>

                <Button variant="primary" onClick={() => startScenario(scn)}>
                  <Wrench className="h-4 w-4" aria-hidden="true" />
                  {ar.troubleshooting.startBtn}
                </Button>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  const currentNode = session.currentNodeId
    ? activeScenario.nodes.find((n) => n.id === session.currentNodeId) ?? null
    : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" onClick={() => setActiveId(null)}>
          <ArrowRight className="h-4 w-4" />
          {ar.troubleshooting.backToList}
        </Button>
        <div className="flex items-center gap-2">
          <Badge variant="draft">{ar.legal.aiDraftBadge}</Badge>
          <Badge variant="clinical">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {ar.troubleshooting.costLabel}: {session.totalCost} {ar.troubleshooting.costUnit}
            </span>
          </Badge>
        </div>
      </div>

      <DisclaimerBanner />

      <Card className="border-accent/40 bg-accent/5">
        <p className="text-xs font-bold text-accent">{ar.troubleshooting.reportTitle}</p>
        <h1 className="mt-1 text-xl font-bold text-ink">{activeScenario.titleAr}</h1>
        <p className="mt-1 text-sm text-ink-muted">{activeScenario.reportAr}</p>
      </Card>

      {/* Action Log */}
      {session.logs.length > 0 && (
        <Card className="space-y-2">
          <h2 className="text-sm font-bold text-ink">{ar.troubleshooting.logTitle}</h2>
          <ol className="space-y-2">
            {session.logs.map((entry, idx) => (
              <li
                key={`${entry.nodeId}-${entry.optionId}-${idx}`}
                className="rounded-xl border border-line bg-surface-alt p-3 text-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">
                    {idx + 1}. {entry.labelAr}
                  </span>
                  <Badge variant="neutral">
                    +{entry.cost} {ar.troubleshooting.costUnit}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-ink-muted">{entry.outcomeAr}</p>
              </li>
            ))}
          </ol>
        </Card>
      )}

      {/* Current Step Options */}
      {!session.submitted && currentNode && !showDiagnosis && (
        <Card className="space-y-3">
          <h2 className="text-sm font-bold text-accent">{ar.troubleshooting.currentStepTitle}</h2>
          <p className="text-sm font-semibold text-ink">{currentNode.promptAr}</p>
          <div className="space-y-2">
            {currentNode.options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleChooseOption(opt.id)}
                className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-line bg-surface-alt px-4 py-3 text-start text-sm text-ink transition-colors hover:border-accent hover:bg-accent/10"
              >
                <span>{opt.labelAr}</span>
                <Badge variant="neutral">
                  {opt.cost} {ar.troubleshooting.costUnit}
                </Badge>
              </button>
            ))}
          </div>

          {session.logs.length > 0 && (
            <Button variant="secondary" onClick={() => setShowDiagnosis(true)}>
              {ar.troubleshooting.goToDiagnosisBtn}
            </Button>
          )}
        </Card>
      )}

      {/* Final Diagnosis Picker */}
      {!session.submitted && (showDiagnosis || !currentNode) && (
        <Card className="space-y-3 border-info/40">
          <h2 className="text-base font-bold text-ink">{ar.troubleshooting.diagnosisTitle}</h2>
          <div className="space-y-2">
            {activeScenario.diagnosisChoices.map((choice) => (
              <label
                key={choice.id}
                className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm ${
                  pickedDiagnosisId === choice.id
                    ? 'border-accent bg-accent/15 text-ink'
                    : 'border-line bg-surface-alt text-ink-muted'
                }`}
              >
                <input
                  type="radio"
                  name="diagnosis"
                  value={choice.id}
                  checked={pickedDiagnosisId === choice.id}
                  onChange={() => setPickedDiagnosisId(choice.id)}
                  className="accent-accent"
                />
                <span>{choice.labelAr}</span>
              </label>
            ))}
          </div>
          <Button
            variant="primary"
            disabled={!pickedDiagnosisId}
            onClick={handleSubmitDiagnosis}
          >
            {ar.troubleshooting.submitDiagnosisBtn}
          </Button>
        </Card>
      )}

      {/* Evaluation & Explanation */}
      {session.submitted && (
        <Card
          className={`space-y-3 ${
            session.isCorrect ? 'border-success/50 bg-success/10' : 'border-danger/50 bg-danger/10'
          }`}
        >
          <div className="flex items-center gap-2 text-base font-bold">
            {session.isCorrect ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-success" />
                <span className="text-success">{ar.troubleshooting.correctTitle}</span>
              </>
            ) : (
              <>
                <XCircle className="h-5 w-5 text-danger" />
                <span className="text-danger">{ar.troubleshooting.wrongTitle}</span>
              </>
            )}
          </div>

          <div className="rounded-xl border border-line bg-surface p-3 text-sm text-ink">
            <p className="font-bold text-accent">{ar.troubleshooting.explanationTitle}</p>
            <p className="mt-1 text-ink-muted">{activeScenario.explanationAr}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => startScenario(activeScenario)}>
              <RotateCcw className="h-4 w-4" />
              {ar.troubleshooting.retryBtn}
            </Button>
            <Button variant="primary" onClick={() => setActiveId(null)}>
              {ar.troubleshooting.backToList}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
