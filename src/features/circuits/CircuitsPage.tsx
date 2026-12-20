import { useMemo, useState } from 'react';
import { ar } from '@/core/i18n/ar';
import { Badge } from '@/ui/Badge';
import { BdiLtr } from '@/ui/BdiLtr';
import { Card } from '@/ui/Card';
import { DisclaimerBanner } from '@/ui/DisclaimerBanner';

type CircuitId = 'rc-lpf' | 'rc-hpf' | 'notch-50' | 'non-inv-amp';

interface CircuitDef {
  id: CircuitId;
  titleAr: string;
  titleEn: string;
  descAr: string;
  formula: string;
}

const CIRCUITS: CircuitDef[] = [
  {
    id: 'rc-lpf',
    titleAr: 'مرشح RC منخفض التردد (Low-Pass)',
    titleEn: 'RC Low-Pass Filter',
    descAr: 'يمرر الإشارات الحيوية البطيئة ويُضعف الضجيج عالي التردد قبل المحول الرقمي ADC.',
    formula: '|H(f)| = 1 / √(1 + (f / fc)²)',
  },
  {
    id: 'rc-hpf',
    titleAr: 'مرشح RC عالي التردد (High-Pass)',
    titleEn: 'RC High-Pass Filter',
    descAr: 'يزيل انزياح التيار المستمر (DC Offset) وتذبذب خط الأساس في إشارات ECG وEEG.',
    formula: '|H(f)| = (f / fc) / √(1 + (f / fc)²)',
  },
  {
    id: 'notch-50',
    titleAr: 'مرشح ثغري 50 Hz (Notch)',
    titleEn: '50 Hz Notch Filter',
    descAr: 'يُضعف تداخل كهرباء الشبكة عند 50 Hz مع الحفاظ على باقي طيف إشارة ECG.',
    formula: '|H(f)| = |1 - (f/f0)²| / √((1 - (f/f0)²)² + (f/(Q·f0))²)',
  },
  {
    id: 'non-inv-amp',
    titleAr: 'مضخم عمليات غير عاكس',
    titleEn: 'Non-Inverting Op-Amp',
    descAr: 'يرفع سعة الإشارات الصغيرة بممانعة دخل عالية دون عكس الطور.',
    formula: 'Gain = 1 + (Rf / Rin)',
  },
];

function CircuitSchematicSvg({ circuitId }: { circuitId: CircuitId }) {
  return (
    <svg viewBox="0 0 320 120" className="h-28 w-full text-ink" role="img" aria-label="مخطط الدائرة">
      {circuitId === 'rc-lpf' && (
        <g stroke="currentColor" strokeWidth="2" fill="none">
          <line x1="20" y1="40" x2="90" y2="40" />
          <rect x="90" y="30" width="60" height="20" stroke="#2DD4BF" />
          <text x="120" y="22" fill="#2DD4BF" fontSize="11" textAnchor="middle" stroke="none">
            R
          </text>
          <line x1="150" y1="40" x2="290" y2="40" />
          <line x1="210" y1="40" x2="210" y2="62" />
          <line x1="194" y1="62" x2="226" y2="62" stroke="#38BDF8" />
          <line x1="194" y1="72" x2="226" y2="72" stroke="#38BDF8" />
          <text x="242" y="70" fill="#38BDF8" fontSize="11" stroke="none">
            C
          </text>
          <line x1="210" y1="72" x2="210" y2="100" />
          <line x1="20" y1="100" x2="290" y2="100" strokeOpacity="0.4" />
          <text x="24" y="30" fill="currentColor" fontSize="10" stroke="none">Vin</text>
          <text x="275" y="30" fill="#2DD4BF" fontSize="10" stroke="none">Vout</text>
        </g>
      )}
      {circuitId === 'rc-hpf' && (
        <g stroke="currentColor" strokeWidth="2" fill="none">
          <line x1="20" y1="40" x2="105" y2="40" />
          <line x1="105" y1="24" x2="105" y2="56" stroke="#38BDF8" />
          <line x1="115" y1="24" x2="115" y2="56" stroke="#38BDF8" />
          <text x="110" y="18" fill="#38BDF8" fontSize="11" textAnchor="middle" stroke="none">
            C
          </text>
          <line x1="115" y1="40" x2="290" y2="40" />
          <line x1="210" y1="40" x2="210" y2="52" />
          <rect x="200" y="52" width="20" height="36" stroke="#2DD4BF" />
          <text x="234" y="74" fill="#2DD4BF" fontSize="11" stroke="none">
            R
          </text>
          <line x1="210" y1="88" x2="210" y2="100" />
          <line x1="20" y1="100" x2="290" y2="100" strokeOpacity="0.4" />
          <text x="24" y="30" fill="currentColor" fontSize="10" stroke="none">Vin</text>
          <text x="275" y="30" fill="#2DD4BF" fontSize="10" stroke="none">Vout</text>
        </g>
      )}
      {circuitId === 'notch-50' && (
        <g stroke="currentColor" strokeWidth="2" fill="none">
          <line x1="20" y1="55" x2="85" y2="55" />
          <rect x="85" y="32" width="150" height="46" rx="8" stroke="#F59E0B" />
          <text x="160" y="54" fill="#F59E0B" fontSize="11" textAnchor="middle" stroke="none">
            Twin-T Notch 50 Hz
          </text>
          <text x="160" y="69" fill="currentColor" fontSize="9" textAnchor="middle" stroke="none">
            High-Q Rejection Band
          </text>
          <line x1="235" y1="55" x2="295" y2="55" />
          <text x="24" y="45" fill="currentColor" fontSize="10" stroke="none">ECG In</text>
          <text x="262" y="45" fill="#2DD4BF" fontSize="10" stroke="none">Clean Out</text>
        </g>
      )}
      {circuitId === 'non-inv-amp' && (
        <g stroke="currentColor" strokeWidth="2" fill="none">
          <line x1="25" y1="45" x2="115" y2="45" />
          <polygon points="115,25 115,85 195,55" stroke="#2DD4BF" />
          <text x="125" y="49" fill="currentColor" fontSize="11" stroke="none">+</text>
          <text x="125" y="71" fill="currentColor" fontSize="11" stroke="none">-</text>
          <line x1="195" y1="55" x2="290" y2="55" />
          <path d="M115,70 L85,70 L85,100 L165,100 L225,100 L225,55" stroke="#38BDF8" />
          <rect x="145" y="92" width="42" height="16" fill="#060D14" stroke="#38BDF8" />
          <text x="166" y="103" fill="#38BDF8" fontSize="9" textAnchor="middle" stroke="none">Rf</text>
          <text x="24" y="36" fill="currentColor" fontSize="10" stroke="none">Vin</text>
          <text x="270" y="45" fill="#2DD4BF" fontSize="10" stroke="none">Vout</text>
        </g>
      )}
    </svg>
  );
}

export function CircuitsPage() {
  const [circuitId, setCircuitId] = useState<CircuitId>('rc-lpf');
  const [rKohm, setRKohm] = useState(10);
  const [cNf, setCNf] = useState(100);
  const [qFactor, setQFactor] = useState(5);
  const [rfKohm, setRfKohm] = useState(90);
  const [rinKohm, setRinKohm] = useState(10);
  const [testFreqHz, setTestFreqHz] = useState(50);

  const activeDef = CIRCUITS.find((c) => c.id === circuitId) ?? CIRCUITS[0]!;
  const fc = 1 / (2 * Math.PI * (rKohm * 1e3) * (cNf * 1e-9));
  const opGain = 1 + rfKohm / Math.max(0.5, rinKohm);

  const gainAtFreq = (f: number): number => {
    if (circuitId === 'rc-lpf') return 1 / Math.sqrt(1 + (f / fc) ** 2);
    if (circuitId === 'rc-hpf') return (f / fc) / Math.sqrt(1 + (f / fc) ** 2);
    if (circuitId === 'notch-50') {
      const f0 = 50;
      const num = Math.abs(1 - (f / f0) ** 2);
      const den = Math.sqrt((1 - (f / f0) ** 2) ** 2 + (f / (qFactor * f0)) ** 2);
      return num / Math.max(1e-5, den);
    }
    return opGain;
  };

  const currentGain = gainAtFreq(testFreqHz);
  const currentDb = 20 * Math.log10(Math.max(1e-4, currentGain));

  const bodePoints = useMemo(() => {
    const w = 320;
    const h = 110;
    const pad = 16;
    const freqs = Array.from({ length: 48 }, (_, i) => Math.pow(10, 0.3 + (i / 47) * 2.7));
    const dbs = freqs.map((f) => {
      const raw = 20 * Math.log10(Math.max(1e-3, gainAtFreq(f)));
      return Math.max(-40, Math.min(35, raw));
    });
    const minDb = Math.min(-35, ...dbs);
    const maxDb = Math.max(6, ...dbs);
    return freqs
      .map((_, i) => {
        const x = pad + (i / (freqs.length - 1)) * (w - pad * 2);
        const y = h - pad - ((dbs[i]! - minDb) / (maxDb - minDb || 1)) * (h - pad * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [circuitId, rKohm, cNf, qFactor, rfKohm, rinKohm]);

  const { inWave, outWave } = useMemo(() => {
    const w = 320;
    const h = 90;
    const mid = h / 2;
    const gNorm = circuitId === 'non-inv-amp' ? Math.min(1.1, currentGain / 15) : Math.min(1, currentGain);
    const inPts: string[] = [];
    const outPts: string[] = [];
    for (let i = 0; i <= 60; i += 1) {
      const t = i / 60;
      const x = 10 + t * (w - 20);
      const yIn = mid - Math.sin(2 * Math.PI * 3 * t) * 24;
      const yOut = mid - Math.sin(2 * Math.PI * 3 * t) * (24 * gNorm);
      inPts.push(`${x.toFixed(1)},${yIn.toFixed(1)}`);
      outPts.push(`${x.toFixed(1)},${yOut.toFixed(1)}`);
    }
    return { inWave: inPts.join(' '), outWave: outPts.join(' ') };
  }, [circuitId, currentGain]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-ink">{ar.circuits.title}</h1>
        <p className="mt-1 text-sm text-ink-muted">{ar.circuits.subtitle}</p>
      </div>

      <DisclaimerBanner />

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {CIRCUITS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCircuitId(c.id)}
            className={`min-h-12 rounded-xl border p-3 text-start text-sm font-bold transition-colors ${
              c.id === circuitId
                ? 'border-accent bg-accent/15 text-ink'
                : 'border-line bg-surface-alt text-ink-muted hover:text-ink'
            }`}
          >
            {c.titleAr}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-ink">{ar.circuits.schematicTitle}</h2>
            <Badge variant="clinical">
              <BdiLtr>{activeDef.titleEn}</BdiLtr>
            </Badge>
          </div>
          <div className="rounded-xl border border-line bg-[#060D14] p-2">
            <CircuitSchematicSvg circuitId={circuitId} />
          </div>
          <p className="text-xs text-ink-muted">{activeDef.descAr}</p>
          <p className="rounded-lg bg-surface-alt p-2 font-mono text-xs text-info" dir="ltr">
            {activeDef.formula}
          </p>

          <div className="space-y-3 pt-1">
            <h3 className="text-sm font-bold text-ink">{ar.circuits.paramsTitle}</h3>

            {(circuitId === 'rc-lpf' || circuitId === 'rc-hpf') && (
              <>
                <label className="block text-xs">
                  <div className="flex justify-between">
                    <span>المقاومة R</span>
                    <BdiLtr>{rKohm} kΩ</BdiLtr>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={100}
                    value={rKohm}
                    onChange={(e) => setRKohm(Number(e.target.value))}
                    className="mt-1 h-2 w-full accent-accent"
                  />
                </label>
                <label className="block text-xs">
                  <div className="flex justify-between">
                    <span>السعة C</span>
                    <BdiLtr>{cNf} nF</BdiLtr>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={1000}
                    step={10}
                    value={cNf}
                    onChange={(e) => setCNf(Number(e.target.value))}
                    className="mt-1 h-2 w-full accent-info"
                  />
                </label>
              </>
            )}

            {circuitId === 'notch-50' && (
              <label className="block text-xs">
                <div className="flex justify-between">
                  <span>عامل الجودة (Q-Factor)</span>
                  <BdiLtr>{qFactor}</BdiLtr>
                </div>
                <input
                  type="range"
                  min={1}
                  max={20}
                  value={qFactor}
                  onChange={(e) => setQFactor(Number(e.target.value))}
                  className="mt-1 h-2 w-full accent-warning"
                />
              </label>
            )}

            {circuitId === 'non-inv-amp' && (
              <>
                <label className="block text-xs">
                  <div className="flex justify-between">
                    <span>مقاومة التغذية العكسية Rf</span>
                    <BdiLtr>{rfKohm} kΩ</BdiLtr>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={200}
                    value={rfKohm}
                    onChange={(e) => setRfKohm(Number(e.target.value))}
                    className="mt-1 h-2 w-full accent-accent"
                  />
                </label>
                <label className="block text-xs">
                  <div className="flex justify-between">
                    <span>مقاومة الدخل Rin</span>
                    <BdiLtr>{rinKohm} kΩ</BdiLtr>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={50}
                    value={rinKohm}
                    onChange={(e) => setRinKohm(Number(e.target.value))}
                    className="mt-1 h-2 w-full accent-info"
                  />
                </label>
              </>
            )}

            <label className="block text-xs">
              <div className="flex justify-between">
                <span>تردد الإشارة المختبرة</span>
                <BdiLtr>{testFreqHz} Hz</BdiLtr>
              </div>
              <input
                type="range"
                min={1}
                max={500}
                value={testFreqHz}
                onChange={(e) => setTestFreqHz(Number(e.target.value))}
                className="mt-1 h-2 w-full accent-accent"
              />
            </label>
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl bg-surface-alt p-3">
              <p className="text-xs text-ink-muted">
                {circuitId === 'non-inv-amp'
                  ? 'الربح الكلي'
                  : circuitId === 'notch-50'
                    ? 'تردد الرفض f0'
                    : 'تردد القطع fc'}
              </p>
              <p className="mt-1 text-lg font-bold text-accent" dir="ltr">
                {circuitId === 'non-inv-amp'
                  ? `${opGain.toFixed(1)}×`
                  : circuitId === 'notch-50'
                    ? '50 Hz'
                    : `${fc.toFixed(1)} Hz`}
              </p>
            </div>
            <div className="rounded-xl bg-surface-alt p-3">
              <p className="text-xs text-ink-muted">
                الاستجابة عند <BdiLtr>{testFreqHz} Hz</BdiLtr>
              </p>
              <p className="mt-1 text-lg font-bold text-info" dir="ltr">
                {currentDb.toFixed(1)} dB
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-[#060D14] p-3">
            <p className="mb-1 text-xs font-semibold text-slate-300">{ar.circuits.bodeTitle}</p>
            <svg viewBox="0 0 320 110" className="h-28 w-full" role="img" aria-label="Bode plot">
              <line x1="16" y1="94" x2="304" y2="94" stroke="#334155" />
              <line x1="16" y1="16" x2="16" y2="94" stroke="#334155" />
              <polyline fill="none" stroke="#2DD4BF" strokeWidth="2.5" points={bodePoints} />
            </svg>
          </div>

          <div className="rounded-xl border border-line bg-[#060D14] p-3">
            <div className="mb-1 flex items-center justify-between text-xs text-slate-300">
              <span>{ar.circuits.waveformTitle}</span>
              <span className="flex gap-3">
                <span className="text-slate-400">الدخل</span>
                <span className="text-[#38BDF8]">الخرج</span>
              </span>
            </div>
            <svg viewBox="0 0 320 90" className="h-24 w-full" role="img" aria-label="Waveforms">
              <polyline fill="none" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="4 3" points={inWave} />
              <polyline fill="none" stroke="#38BDF8" strokeWidth="2.5" points={outWave} />
            </svg>
          </div>
        </Card>
      </div>
    </div>
  );
}
