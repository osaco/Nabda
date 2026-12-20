import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Activity, ArrowRight, ExternalLink, FileQuestion } from 'lucide-react';
import { ar } from '@/core/i18n/ar';
import { Badge } from '@/ui/Badge';
import { BdiLtr } from '@/ui/BdiLtr';
import { Card } from '@/ui/Card';
import { DisclaimerBanner } from '@/ui/DisclaimerBanner';
import { BlockDiagramSvg } from './BlockDiagramSvg';
import { getDeviceById } from './departments';

const TABS = [
  { id: 'overview', label: 'نظرة عامة' },
  { id: 'principle', label: 'مبدأ العمل' },
  { id: 'diagram', label: 'المخطط الكتلي' },
  { id: 'sensors', label: 'الحساسات' },
  { id: 'circuits', label: 'الدوائر' },
  { id: 'faults', label: 'الأعطال والتشخيص' },
  { id: 'maintenance', label: 'الصيانة والمعايرة' },
  { id: 'manuals', label: 'الكتيبات (روابط)' },
  { id: 'references', label: 'المراجع' },
  { id: 'quiz', label: 'اختبار الجهاز' },
] as const;

type TabId = (typeof TABS)[number]['id'];

export function DeviceDetailPage() {
  const { deviceId } = useParams<{ deviceId: string }>();
  const device = deviceId ? getDeviceById(deviceId) : undefined;
  const [activeTab, setActiveTab] = useState<TabId>('overview');

  if (!device) {
    return (
      <Card className="space-y-3 py-8 text-center">
        <p className="text-sm text-ink-muted">الجهاز المطلوب غير موجود.</p>
        <Link
          to="/devices"
          className="inline-flex min-h-touch items-center rounded-xl bg-pulse px-4 text-sm font-bold text-surface"
        >
          العودة لمكتبة الأجهزة
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Link
        to="/devices"
        className="inline-flex min-h-touch items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"
      >
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
        <span>{ar.nav.devices}</span>
      </Link>

      <DisclaimerBanner />

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          {device.reviewStatus === 'ai-draft' && (
            <Badge variant="draft">{ar.legal.aiDraftBadge}</Badge>
          )}
          <Badge variant={device.status === 'complete' ? 'pulse' : 'neutral'}>
            {device.status === 'complete' ? 'مكتمل' : 'مخطط — قريباً'}
          </Badge>
        </div>
        <h1 className="text-xl font-bold text-ink">{device.nameAr}</h1>
        <p className="text-sm text-clinical">
          <BdiLtr>{device.nameEn}</BdiLtr>
        </p>
      </header>

      {device.status === 'planned' ? (
        <Card className="space-y-3">
          <p className="text-sm leading-relaxed text-ink">{device.summary}</p>
          <p className="text-xs leading-relaxed text-ink-muted">{device.principle}</p>
          <p className="text-xs text-clinical">
            هذا الجهاز ضمن خطة التوسع القادمة — تم إكمال شاشة مراقبة المريض و ESU كشريحة مرجعية كاملة.
          </p>
        </Card>
      ) : (
        <>
          <div
            role="tablist"
            aria-label="أقسام صفحة الجهاز"
            className="flex gap-2 overflow-x-auto pb-1"
          >
            {TABS.map((tab) => (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-touch shrink-0 rounded-xl border px-3.5 text-xs font-bold ${
                  activeTab === tab.id
                    ? 'border-pulse bg-pulse-soft text-pulse-strong'
                    : 'border-border bg-surface-elevated text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <Card className="space-y-3">
              <p className="text-sm leading-relaxed text-ink">{device.summary}</p>
              {device.simulatorId && (
                <Link
                  to="/lab"
                  className="inline-flex min-h-touch items-center gap-2 rounded-xl bg-pulse px-4 text-sm font-bold text-surface"
                >
                  <Activity className="h-4 w-4" aria-hidden="true" />
                  <span>افتح محاكي الجهاز في المختبر الافتراضي</span>
                </Link>
              )}
            </Card>
          )}

          {activeTab === 'principle' && (
            <Card>
              <p className="text-sm leading-relaxed text-ink">{device.principle}</p>
            </Card>
          )}

          {activeTab === 'diagram' && <BlockDiagramSvg diagram={device.blockDiagram} />}

          {activeTab === 'sensors' && (
            <Card>
              <ul className="list-disc space-y-2 ps-5 text-sm leading-relaxed text-ink">
                {device.sensors.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </Card>
          )}

          {activeTab === 'circuits' && (
            <Card>
              <ul className="list-disc space-y-2 ps-5 text-sm leading-relaxed text-ink">
                {device.circuits.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </Card>
          )}

          {activeTab === 'faults' && (
            <div className="space-y-3">
              {device.faults.map((fault) => (
                <Card key={fault.symptom} className="space-y-2.5">
                  <h2 className="text-sm font-bold text-alarm-high">{fault.symptom}</h2>
                  <div>
                    <p className="text-xs font-bold text-ink-muted">الأسباب المحتملة:</p>
                    <ul className="mt-1 list-disc space-y-1 ps-5 text-xs leading-relaxed text-ink">
                      {fault.causes.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-pulse">خطوات التشخيص:</p>
                    <ol className="mt-1 list-decimal space-y-1 ps-5 text-xs leading-relaxed text-ink">
                      {fault.diagnosisSteps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {activeTab === 'maintenance' && (
            <Card className="space-y-3">
              <div>
                <h2 className="text-xs font-bold text-ink-muted">الجدول الدوري</h2>
                <p className="mt-1 text-sm text-ink">{device.maintenance.intervals}</p>
              </div>
              <div>
                <h2 className="text-xs font-bold text-ink-muted">مهام الصيانة الوقائية</h2>
                <ul className="mt-1 list-disc space-y-1.5 ps-5 text-sm text-ink">
                  {device.maintenance.tasks.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="text-xs font-bold text-pulse">خطوات المعايرة</h2>
                <ul className="mt-1 list-disc space-y-1.5 ps-5 text-sm text-ink">
                  {device.maintenance.calibration.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            </Card>
          )}

          {activeTab === 'manuals' && (
            <Card className="space-y-3">
              <p className="text-xs text-ink-muted">
                للالتزام بحقوق النشر، الكتيبات والمصادر الرسمية متاحة كروابط خارجية فقط (LINK-ONLY).
              </p>
              {device.manuals.map((m) => (
                <a
                  key={m.url}
                  href={m.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-touch items-center justify-between gap-2 rounded-xl border border-border bg-surface p-3 text-xs font-medium text-clinical hover:border-pulse"
                >
                  <span>
                    <BdiLtr>{m.title}</BdiLtr>
                  </span>
                  <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              ))}
            </Card>
          )}

          {activeTab === 'references' && (
            <Card>
              <ul className="list-disc space-y-2 ps-5 text-sm leading-relaxed text-ink">
                {device.references.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </Card>
          )}

          {activeTab === 'quiz' && (
            <Card className="space-y-3 py-6 text-center">
              <FileQuestion className="mx-auto h-10 w-10 text-pulse" aria-hidden="true" />
              <p className="text-sm text-ink">
                اختبر فهمك في أعطال ومبادئ عمل {device.nameAr} عبر بنك الأسئلة التفاعلي.
              </p>
              <Link
                to={`/questionbank?topic=${encodeURIComponent(device.quizSetId ?? device.id)}`}
                className="inline-flex min-h-touch items-center rounded-xl bg-pulse px-4 text-sm font-bold text-surface"
              >
                ابدأ اختبار {device.nameAr}
              </Link>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
