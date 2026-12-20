import { useState } from 'react';
import { Check, Copy, Cpu } from 'lucide-react';
import { ar } from '@/core/i18n/ar';
import { Badge } from '@/ui/Badge';
import { BdiLtr } from '@/ui/BdiLtr';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';

interface MicroProject {
  id: string;
  board: 'Arduino Uno' | 'ESP32';
  titleAr: string;
  summaryAr: string;
  bom: string[];
  pins: Array<{ part: string; pin: string }>;
  stepsAr: string[];
  code: string;
}

const PROJECTS: MicroProject[] = [
  {
    id: 'ppg-pulse',
    board: 'Arduino Uno',
    titleAr: 'مستشعر نبض القلب البصري (PPG Heart Rate)',
    summaryAr: 'قراءة موجة النبض من الإصبع وحساب معدل ضربات القلب (BPM) باستخدام حساس بصري رخيص.',
    bom: ['Arduino Uno أو Nano', 'حساس نبض بصري (LED أحمر + Photodiode)', 'مقاومة 220 Ω ومقاومة 10 kΩ', 'لوحة تجارب وأسلاك توصيل'],
    pins: [
      { part: 'LED Anode (220 Ω)', pin: '5V' },
      { part: 'Photodiode Signal', pin: 'A0' },
      { part: 'Ground', pin: 'GND' },
    ],
    stepsAr: [
      'ثبّت الثنائي الضوئي مقابل الـ LED الأحمر بحيث يوضع الإصبع بينهما مع تغطية جانبية لمنع ضوء الغرفة.',
      'ارفع الكود وافتح Serial Plotter على سرعة 115200 baud لمشاهدة موجة النبض.',
      'اضبط قيمة العتبة (threshold) بناءً على منتصف قمة الموجة وقاعها.',
    ],
    code: `const int PPG_PIN = A0;
int threshold = 540;
bool above = false;
unsigned long lastBeat = 0;

void setup() {
  Serial.begin(115200);
}

void loop() {
  int val = analogRead(PPG_PIN);
  unsigned long now = millis();
  if (val > threshold && !above && (now - lastBeat > 300)) {
    above = true;
    unsigned long bpm = 60000UL / (now - lastBeat);
    lastBeat = now;
    Serial.print("BPM:");
    Serial.println(bpm);
  } else if (val < threshold - 15) {
    above = false;
  }
  delay(10);
}`,
  },
  {
    id: 'esp32-thermometer',
    board: 'ESP32',
    titleAr: 'مقياس حرارة طبي رقمي مع إنذار (NTC)',
    summaryAr: 'قياس الحرارة باستخدام مقاومة حرارية NTC ومعادلة بيتا (Beta) مع إطلاق إنذار صوتي عند تجاوز 38°C.',
    bom: ['ESP32 DevKit', 'مقاومة حرارية NTC 10kΩ (Beta 3950)', 'مقاومة مرجعية 10 kΩ', 'طنان (Buzzer) 3.3V'],
    pins: [
      { part: 'NTC Divider Midpoint', pin: 'GPIO 34' },
      { part: 'Alarm Buzzer', pin: 'GPIO 25' },
      { part: 'Divider VCC / GND', pin: '3.3V / GND' },
    ],
    stepsAr: [
      'وصّل مجزئ الجهد بين 3.3V وGND بحيث تتصل المقاومة الحرارية بالـ 3.3V.',
      'افتح Serial Monitor لمراقبة الحرارة، ثم اختبر الإنذار برفع حرارة الحساس بيدك.',
    ],
    code: `#include <math.h>
const int NTC_PIN = 34;
const int BUZZER_PIN = 25;
const float R_REF = 10000.0;
const float BETA = 3950.0;
const float T0 = 298.15;

void setup() {
  Serial.begin(115200);
  pinMode(BUZZER_PIN, OUTPUT);
}

void loop() {
  int raw = analogRead(NTC_PIN);
  float v = raw / 4095.0;
  float rNtc = R_REF * (1.0 / max(0.01f, v) - 1.0);
  float tempK = 1.0 / (1.0 / T0 + (1.0 / BETA) * log(rNtc / R_REF));
  float tempC = tempK - 273.15;

  Serial.print("Temp C: ");
  Serial.println(tempC, 2);
  digitalWrite(BUZZER_PIN, tempC >= 38.0 ? HIGH : LOW);
  delay(500);
}`,
  },
  {
    id: 'syringe-pump-edu',
    board: 'Arduino Uno',
    titleAr: 'متحكم مضخة حقن تعليمية (Stepper Motor)',
    summaryAr: 'التحكم بسرعة محرك خطوي لحساب معدل الدفع (mL/h) مع مفتاح نهاية شوط للحماية.',
    bom: ['Arduino Uno', 'محرك خطوي NEMA17 + درايفر A4988', 'مفتاح نهاية شوط (Limit Switch)', 'محقنة بلاستيكية 50 mL للتجربة'],
    pins: [
      { part: 'A4988 STEP', pin: 'D3' },
      { part: 'A4988 DIR', pin: 'D4' },
      { part: 'Limit Switch', pin: 'D7 (INPUT_PULLUP)' },
    ],
    stepsAr: [
      'وصّل المحرك عبر درايفر A4988 وتأكد من ضبط تيار الدرايفر قبل التشغيل.',
      'ثبّت مفتاح نهاية الشوط عند أقصى حركة للمكبس لإيقاف المحرك فوراً وحماية المحقنة.',
      'عاير عدد الخطوات اللازم لدفع 1 mL باستخدام ميزان أو مخبار مدرج.',
    ],
    code: `const int STEP_PIN = 3;
const int DIR_PIN = 4;
const int LIMIT_PIN = 7;
const unsigned long STEP_DELAY_US = 2500;

void setup() {
  pinMode(STEP_PIN, OUTPUT);
  pinMode(DIR_PIN, OUTPUT);
  pinMode(LIMIT_PIN, INPUT_PULLUP);
  digitalWrite(DIR_PIN, HIGH);
}

void loop() {
  if (digitalRead(LIMIT_PIN) == LOW) {
    return; // Stop safely at end-of-travel
  }
  digitalWrite(STEP_PIN, HIGH);
  delayMicroseconds(STEP_DELAY_US);
  digitalWrite(STEP_PIN, LOW);
  delayMicroseconds(STEP_DELAY_US);
}`,
  },
];

export function ProjectsPage() {
  const [selectedId, setSelectedId] = useState<string>(PROJECTS[0]!.id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const active = PROJECTS.find((p) => p.id === selectedId) ?? PROJECTS[0]!;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(active.code);
      setCopiedId(active.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard API may be blocked in insecure contexts
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-ink">{ar.projects.title}</h1>
        <p className="mt-1 text-sm text-ink-muted">{ar.projects.subtitle}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {PROJECTS.map((proj) => (
          <Button
            key={proj.id}
            variant={proj.id === active.id ? 'primary' : 'secondary'}
            onClick={() => setSelectedId(proj.id)}
          >
            <Cpu className="h-4 w-4" aria-hidden="true" />
            {proj.titleAr}
          </Button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-ink">{active.titleAr}</h2>
            <div className="flex gap-1.5">
              <Badge variant="clinical">
                <BdiLtr>{active.board}</BdiLtr>
              </Badge>
              <Badge variant="draft">{ar.legal.aiDraftBadge}</Badge>
            </div>
          </div>
          <p className="text-sm text-ink-muted">{active.summaryAr}</p>

          <div>
            <h3 className="text-sm font-bold text-ink">{ar.projects.bomTitle}</h3>
            <ul className="mt-1.5 list-disc space-y-1 ps-5 text-sm text-ink-muted">
              {active.bom.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-bold text-ink">{ar.projects.wiringTitle}</h3>
            <div className="rounded-xl border border-line bg-[#060D14] p-3">
              <svg viewBox="0 0 320 120" className="h-28 w-full" role="img" aria-label={active.titleAr}>
                <rect x="20" y="20" width="110" height="80" rx="8" fill="#0F172A" stroke="#2DD4BF" strokeWidth="2" />
                <text x="75" y="62" fill="#2DD4BF" fontSize="11" fontWeight="700" textAnchor="middle">
                  {active.board}
                </text>
                {active.pins.map((p, i) => {
                  const y = 36 + i * 24;
                  return (
                    <g key={p.part}>
                      <line x1="130" y1={y} x2="205" y2={y} stroke="#38BDF8" strokeWidth="2" />
                      <text x="167" y={y - 4} fill="#38BDF8" fontSize="8" textAnchor="middle">
                        {p.pin}
                      </text>
                      <rect x="205" y={y - 9} width="95" height="18" rx="4" fill="#1E293B" stroke="#94A3B8" />
                      <text x="252" y={y + 3} fill="#F8FAFC" fontSize="8" textAnchor="middle">
                        {p.part}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-ink">{ar.projects.stepsTitle}</h3>
            <ol className="mt-1.5 list-decimal space-y-1 ps-5 text-sm text-ink-muted">
              {active.stepsAr.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-ink">{ar.projects.codeTitle}</h3>
            <Button variant="secondary" onClick={() => void handleCopy()}>
              {copiedId === active.id ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiedId === active.id ? ar.projects.copiedBtn : ar.projects.copyCodeBtn}
            </Button>
          </div>
          <pre
            dir="ltr"
            className="overflow-x-auto rounded-xl border border-line bg-[#03070B] p-3 text-xs leading-relaxed text-slate-200"
          >
            <code>{active.code}</code>
          </pre>
        </Card>
      </div>
    </div>
  );
}
