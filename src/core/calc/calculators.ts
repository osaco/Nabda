import { fmt, type EngineeringCalculator } from './types';

export const ENGINEERING_CALCULATORS: EngineeringCalculator[] = [
  {
    id: 'rc-filter',
    titleAr: 'مرشح RC منخفض/عالي التردد',
    titleEn: 'RC Cutoff Frequency',
    categoryAr: 'إشارات ودوائر',
    fields: [
      { key: 'rKohm', labelAr: 'المقاومة R', unit: 'kΩ', defaultValue: 10, min: 0.01, step: 0.5 },
      { key: 'cNf', labelAr: 'السعة C', unit: 'nF', defaultValue: 100, min: 0.1, step: 1 },
    ],
    compute: ({ rKohm = 10, cNf = 100 }) => {
      const r = Math.max(0.001, rKohm) * 1e3;
      const c = Math.max(0.001, cNf) * 1e-9;
      const tau = r * c;
      const fc = 1 / (2 * Math.PI * tau);
      const points = Array.from({ length: 12 }, (_, idx) => {
        const f = fc * Math.pow(10, -1 + (idx / 11) * 2);
        const gainDb = 20 * Math.log10(1 / Math.sqrt(1 + (f / fc) ** 2));
        return { x: idx, y: Number(gainDb.toFixed(1)) };
      });
      return {
        primaryLabelAr: 'تردد القطع (fc)',
        primaryValue: `${fmt(fc, 2)} Hz`,
        secondary: [{ labelAr: 'الثابت الزمني (τ = RC)', value: `${fmt(tau * 1000, 3)} ms` }],
        formulaLtr: 'fc = 1 / (2π · R · C)',
        stepsAr: [
          `نحوّل القيم إلى الوحدات الأساسية: R = ${fmt(r, 1)} Ω و C = ${fmt(c * 1e9, 2)}×10⁻⁹ F.`,
          `نحسب الثابت الزمني: τ = R × C = ${fmt(tau * 1000, 3)} ms.`,
          `نحسب تردد القطع: fc = 1 / (2π × ${fmt(tau, 6)}) = ${fmt(fc, 2)} Hz.`,
        ],
        noteAr: 'عند تردد القطع تهبط سعة الإشارة إلى 70.7% (أي −3 dB). يُستخدم لتحديد مرشحات إشارات ECG و EMG.',
        plot: { titleAr: 'استجابة المرشح منخفض التردد (dB)', xLabel: '0.1fc → 10fc', yLabel: 'dB', points },
      };
    },
  },
  {
    id: 'in-amp-gain',
    titleAr: 'ربح مضخم الأجهزة (Instrumentation Amp)',
    titleEn: '3-Op-Amp In-Amp Gain',
    categoryAr: 'إشارات ودوائر',
    fields: [
      { key: 'r1', labelAr: 'مقاومة التغذية R1', unit: 'kΩ', defaultValue: 25, min: 0.1, step: 1 },
      { key: 'rg', labelAr: 'مقاومة الربح Rgain', unit: 'kΩ', defaultValue: 1, min: 0.05, step: 0.1 },
      { key: 'r3OverR2', labelAr: 'نسبة المرحلة الثانية R3/R2', unit: '×', defaultValue: 1, min: 0.1, step: 0.5 },
    ],
    compute: ({ r1 = 25, rg = 1, r3OverR2 = 1 }) => {
      const safeRg = Math.max(0.01, rg);
      const stage1 = 1 + (2 * r1) / safeRg;
      const totalGain = stage1 * r3OverR2;
      const gainDb = 20 * Math.log10(Math.max(0.001, totalGain));
      return {
        primaryLabelAr: 'الربح الكلي (Gain)',
        primaryValue: `${fmt(totalGain, 1)} V/V`,
        secondary: [{ labelAr: 'الربح بالديسيبل', value: `${fmt(gainDb, 1)} dB` }],
        formulaLtr: 'G = (1 + 2·R1 / Rgain) · (R3 / R2)',
        stepsAr: [
          `ربح المرحلة التفاضلية الأولى: 1 + (2 × ${r1} / ${safeRg}) = ${fmt(stage1, 2)}.`,
          `نضرب في ربح مرحلة الطرح (${r3OverR2}): G = ${fmt(totalGain, 2)} V/V.`,
          `نحوّل إلى ديسيبل: 20 × log10(${fmt(totalGain, 2)}) = ${fmt(gainDb, 1)} dB.`,
        ],
        noteAr: 'إشارة ECG بحدود 1 mV تحتاج عادةً ربحاً إجمالياً يقارب 500–1000× مع الحفاظ على ربح المرحلة الأولى متوسطاً لتجنب الإشباع.',
      };
    },
  },
  {
    id: 'cmrr',
    titleAr: 'نسبة رفض الإشارة المشتركة (CMRR)',
    titleEn: 'CMRR Calculator',
    categoryAr: 'إشارات ودوائر',
    fields: [
      { key: 'ad', labelAr: 'الربح التفاضلي Ad', unit: 'V/V', defaultValue: 1000, min: 1, step: 10 },
      { key: 'acm', labelAr: 'الربح المشترك Acm', unit: 'V/V', defaultValue: 0.01, min: 0.00001, step: 0.005 },
    ],
    compute: ({ ad = 1000, acm = 0.01 }) => {
      const safeAcm = Math.max(1e-7, acm);
      const ratio = ad / safeAcm;
      const db = 20 * Math.log10(ratio);
      return {
        primaryLabelAr: 'قيمة CMRR',
        primaryValue: `${fmt(db, 1)} dB`,
        secondary: [{ labelAr: 'النسبة الخطية (Ad/Acm)', value: `${fmt(ratio, 0)} : 1` }],
        formulaLtr: 'CMRR(dB) = 20 · log10(Ad / Acm)',
        stepsAr: [
          `نحسب النسبة الخطية: Ad / Acm = ${ad} / ${safeAcm} = ${fmt(ratio, 1)}.`,
          `نأخذ اللوغاريتم العشري ونضرب في 20: CMRR = ${fmt(db, 1)} dB.`,
        ],
        noteAr: 'في أجهزة ECG يُفضّل أن تتجاوز CMRR قيمة 90–100 dB لرفض ضجيج كهرباء الشبكة 50/60 Hz المشترك على جسم المريض.',
      };
    },
  },
  {
    id: 'nyquist-adc',
    titleAr: 'معدل نيكويست ودقة المحول الرقمي (ADC)',
    titleEn: 'Nyquist & ADC Resolution',
    categoryAr: 'معالجة الإشارات',
    fields: [
      { key: 'fMax', labelAr: 'أعلى تردد بالإشارة fmax', unit: 'Hz', defaultValue: 150, min: 1, step: 10 },
      { key: 'bits', labelAr: 'عدد البتات n', unit: 'bit', defaultValue: 12, min: 4, step: 1 },
      { key: 'vRef', labelAr: 'الجهد المرجعي Vref', unit: 'V', defaultValue: 3.3, min: 0.5, step: 0.1 },
    ],
    compute: ({ fMax = 150, bits = 12, vRef = 3.3 }) => {
      const safeBits = Math.max(4, Math.min(24, Math.round(bits)));
      const nyquist = 2 * fMax;
      const recommendedFs = 5 * fMax;
      const levels = Math.pow(2, safeBits);
      const lsbMv = (vRef / levels) * 1000;
      const sqnr = 6.02 * safeBits + 1.76;
      return {
        primaryLabelAr: 'الحد الأدنى لنيكويست (fs)',
        primaryValue: `${fmt(nyquist, 0)} Hz`,
        secondary: [
          { labelAr: 'الموصى به عملياً (5×fmax)', value: `${fmt(recommendedFs, 0)} Hz` },
          { labelAr: 'دقة الخطوة (LSB)', value: `${fmt(lsbMv, 3)} mV` },
          { labelAr: 'نسبة الإشارة لضجيج التكميم (SQNR)', value: `${fmt(sqnr, 1)} dB` },
        ],
        formulaLtr: 'fs ≥ 2·fmax  |  LSB = Vref / 2^n',
        stepsAr: [
          `حسب مبرهنة نيكويست: fs ≥ 2 × ${fMax} = ${fmt(nyquist, 0)} Hz (وعملياً 5× لتسهيل المرشح).`,
          `عدد مستويات التكميم: 2^${safeBits} = ${levels}.`,
          `قيمة الخطوة الصغرى: LSB = ${vRef} / ${levels} = ${fmt(lsbMv, 3)} mV.`,
        ],
        noteAr: 'لإشارة ECG تشخيصية (0.05–150 Hz) يُستخدم عادةً معدل أخذ عينات 500 Hz بدقة 12–16 بت.',
      };
    },
  },
  {
    id: 'defib-energy',
    titleAr: 'طاقة الصدمة الكهربائية وتفريغ المكثف',
    titleEn: 'Defibrillator Capacitor Energy',
    categoryAr: 'أجهزة العناية والطوارئ',
    fields: [
      { key: 'cUf', labelAr: 'سعة المكثف C', unit: 'µF', defaultValue: 32, min: 1, step: 2 },
      { key: 'vVolts', labelAr: 'جهد الشحن V', unit: 'V', defaultValue: 3500, min: 100, step: 100 },
      { key: 'rPatient', labelAr: 'ممانعة صدر المريض R', unit: 'Ω', defaultValue: 50, min: 20, step: 5 },
    ],
    compute: ({ cUf = 32, vVolts = 3500, rPatient = 50 }) => {
      const c = cUf * 1e-6;
      const energyJ = 0.5 * c * vVolts * vVolts;
      const tauMs = rPatient * c * 1000;
      const iPeakA = vVolts / Math.max(1, rPatient);
      const points = Array.from({ length: 12 }, (_, idx) => {
        const tMs = idx * (tauMs / 3);
        const v = vVolts * Math.exp(-tMs / Math.max(0.01, tauMs));
        return { x: idx, y: Number(v.toFixed(0)) };
      });
      return {
        primaryLabelAr: 'الطاقة المخزّنة (E)',
        primaryValue: `${fmt(energyJ, 1)} J`,
        secondary: [
          { labelAr: 'الثابت الزمني للتفريغ (τ = RC)', value: `${fmt(tauMs, 2)} ms` },
          { labelAr: 'التيار الذروي الأولي', value: `${fmt(iPeakA, 1)} A` },
        ],
        formulaLtr: 'E = 0.5 · C · V²  |  τ = R · C',
        stepsAr: [
          `نحوّل السعة إلى فاراد: C = ${cUf} × 10⁻⁶ F.`,
          `نحسب الطاقة: E = 0.5 × ${cUf}×10⁻⁶ × (${vVolts})² = ${fmt(energyJ, 1)} J.`,
          `نحسب الثابت الزمني للتفريغ عبر المريض: τ = ${rPatient} × ${cUf}×10⁻⁶ = ${fmt(tauMs, 2)} ms.`,
        ],
        noteAr: 'الأجهزة الحديثة ثنائية الطور (Biphasic) تستخدم طاقات أقل (120–200 J) بكفاءة أعلى وضرر أقل لعضلة القلب مقارنةً بأحادية الطور.',
        plot: { titleAr: 'منحنى تفريغ جهد المكثف (V)', xLabel: 'الزمن (0 → 4τ)', yLabel: 'V', points },
      };
    },
  },
  {
    id: 'spo2-beer-lambert',
    titleAr: 'نسبة R وتقدير SpO2 (قانون بير-لامبرت)',
    titleEn: 'Pulse Oximetry R-Ratio',
    categoryAr: 'أجهزة المراقبة',
    needsReview: true,
    fields: [
      { key: 'acRed', labelAr: 'مركبة AC للأحمر (660 nm)', unit: 'mV', defaultValue: 18, min: 0.1, step: 1 },
      { key: 'dcRed', labelAr: 'مركبة DC للأحمر', unit: 'mV', defaultValue: 900, min: 1, step: 10 },
      { key: 'acIr', labelAr: 'مركبة AC لتحت الأحمر (940 nm)', unit: 'mV', defaultValue: 36, min: 0.1, step: 1 },
      { key: 'dcIr', labelAr: 'مركبة DC لتحت الأحمر', unit: 'mV', defaultValue: 1000, min: 1, step: 10 },
    ],
    compute: ({ acRed = 18, dcRed = 900, acIr = 36, dcIr = 1000 }) => {
      const rRed = acRed / Math.max(0.01, dcRed);
      const rIr = acIr / Math.max(0.01, dcIr);
      const ratioR = rRed / Math.max(1e-6, rIr);
      // Empirical educational linear approximation SpO2 ≈ 110 - 25 * R
      const spo2Est = Math.max(40, Math.min(100, 110 - 25 * ratioR));
      return {
        primaryLabelAr: 'نسبة التعديل (R-Ratio)',
        primaryValue: fmt(ratioR, 3),
        secondary: [{ labelAr: 'تقدير SpO2 التعليمي', value: `${fmt(spo2Est, 1)}%` }],
        formulaLtr: 'R = (AC_red / DC_red) / (AC_ir / DC_ir)',
        stepsAr: [
          `نسبة الأحمر: ${acRed} / ${dcRed} = ${fmt(rRed, 4)}.`,
          `نسبة تحت الأحمر: ${acIr} / ${dcIr} = ${fmt(rIr, 4)}.`,
          `نسبة R = ${fmt(rRed, 4)} / ${fmt(rIr, 4)} = ${fmt(ratioR, 3)} → SpO2 ≈ 110 − 25×R ≈ ${fmt(spo2Est, 1)}%.`,
        ],
        noteAr: 'العلاقة الخطية (110 − 25R) تقريب تعليمي فقط؛ الأجهزة السريرية تعتمد جداول معايرة تجريبية خاصة بكل حساس.',
      };
    },
  },
  {
    id: 'iv-drip',
    titleAr: 'معدل التنقيط الوريدي ومضخة الحقن',
    titleEn: 'IV Drip & Infusion Rate',
    categoryAr: 'أجهزة العلاج والحقن',
    fields: [
      { key: 'volumeMl', labelAr: 'الحجم الكلي للسائل', unit: 'mL', defaultValue: 500, min: 1, step: 50 },
      { key: 'hours', labelAr: 'مدة التسريب', unit: 'ساعة', defaultValue: 4, min: 0.25, step: 0.5 },
      { key: 'dropFactor', labelAr: 'معامل القطارة (Drop Factor)', unit: 'gtt/mL', defaultValue: 20, min: 10, step: 5 },
    ],
    compute: ({ volumeMl = 500, hours = 4, dropFactor = 20 }) => {
      const safeH = Math.max(0.1, hours);
      const mlPerHour = volumeMl / safeH;
      const gttPerMin = (volumeMl * dropFactor) / (safeH * 60);
      return {
        primaryLabelAr: 'معدل المضخة (mL/h)',
        primaryValue: `${fmt(mlPerHour, 1)} mL/h`,
        secondary: [{ labelAr: 'معدل القطرات (gtt/min)', value: `${fmt(gttPerMin, 0)} قطرة/دقيقة` }],
        formulaLtr: 'Rate = V / t(h)  |  gtt/min = (V · DF) / (t · 60)',
        stepsAr: [
          `معدل المضخة بالساعة: ${volumeMl} / ${safeH} = ${fmt(mlPerHour, 1)} mL/h.`,
          `الزمن بالدقائق: ${safeH} × 60 = ${fmt(safeH * 60, 0)} دقيقة.`,
          `معدل القطرات: (${volumeMl} × ${dropFactor}) / ${fmt(safeH * 60, 0)} = ${fmt(gttPerMin, 1)} قطرة/دقيقة.`,
        ],
        noteAr: 'عند معايرة مضخات الحقن (Infusion Pumps) يُقاس الحجم الفعلي الخارج خلال زمن محدد للتحقق من الدقة (عادةً ±5%).',
      };
    },
  },
  {
    id: 'esu-density',
    titleAr: 'كثافة تيار الكي الجراحي وسلامة قطب العودة',
    titleEn: 'ESU Current & Pad Density',
    categoryAr: 'أجهزة العمليات',
    fields: [
      { key: 'powerW', labelAr: 'قدرة الكي P', unit: 'W', defaultValue: 80, min: 1, step: 10 },
      { key: 'loadOhm', labelAr: 'مقاومة الحمل R', unit: 'Ω', defaultValue: 300, min: 50, step: 25 },
      { key: 'padAreaCm2', labelAr: 'مساحة تماس قطب العودة', unit: 'cm²', defaultValue: 100, min: 2, step: 5 },
    ],
    compute: ({ powerW = 80, loadOhm = 300, padAreaCm2 = 100 }) => {
      const iRmsA = Math.sqrt(powerW / Math.max(1, loadOhm));
      const vRms = Math.sqrt(powerW * Math.max(1, loadOhm));
      const densityMaCm2 = (iRmsA * 1000) / Math.max(0.5, padAreaCm2);
      const riskLabel = densityMaCm2 > 15 ? 'مرتفعة — خطر حرق عند قطب العودة!' : 'آمنة (تشتّت حراري جيد)';
      return {
        primaryLabelAr: 'كثافة التيار عند قطب العودة (J)',
        primaryValue: `${fmt(densityMaCm2, 1)} mA/cm²`,
        secondary: [
          { labelAr: 'التيار الترددي (Irms)', value: `${fmt(iRmsA * 1000, 0)} mA` },
          { labelAr: 'الجهد الترددي (Vrms)', value: `${fmt(vRms, 1)} V` },
          { labelAr: 'تقييم السلامة', value: riskLabel },
        ],
        formulaLtr: 'Irms = √(P / R)  |  J = Irms / Area',
        stepsAr: [
          `نحسب التيار: Irms = √(${powerW} / ${loadOhm}) = ${fmt(iRmsA, 3)} A (${fmt(iRmsA * 1000, 0)} mA).`,
          `نقسم التيار على مساحة قطب العودة (${padAreaCm2} cm²): J = ${fmt(densityMaCm2, 2)} mA/cm².`,
        ],
        noteAr: 'انفصال جزء من لوحة العودة يقلّص المساحة الفعالة فيرفع كثافة التيار J بشكل حاد مسبباً حروقاً حرارية (لهذا وُجد نظام REM).',
      };
    },
  },
  {
    id: 'iec-leakage',
    titleAr: 'مساعد فحص تيار التسرب الطبي (IEC 60601-1)',
    titleEn: 'Medical Leakage Safety Helper',
    categoryAr: 'السلامة الكهربائية',
    needsReview: true,
    fields: [
      { key: 'measuredUa', labelAr: 'تيار التسرب المقاس', unit: 'µA', defaultValue: 8, min: 0, step: 1 },
      { key: 'limitUa', labelAr: 'الحد المرجعي للنوع (CF NC=10, BF NC=100)', unit: 'µA', defaultValue: 10, min: 1, step: 10 },
    ],
    compute: ({ measuredUa = 8, limitUa = 10 }) => {
      const ratioPct = (measuredUa / Math.max(1, limitUa)) * 100;
      const pass = measuredUa <= limitUa;
      return {
        primaryLabelAr: 'نتيجة المقارنة التعليمية',
        primaryValue: pass ? 'ناجح (ضمن الحد)' : 'راسب (تجاوز الحد!)',
        secondary: [{ labelAr: 'النسبة من الحد الأقصى', value: `${fmt(ratioPct, 1)}%` }],
        formulaLtr: 'Margin (%) = (I_measured / I_limit) × 100',
        stepsAr: [
          `نقارن القيمة المقاسة (${measuredUa} µA) بالحد المرجعي المدخل (${limitUa} µA).`,
          `نسبة الاستهلاك من الحد: (${measuredUa} / ${limitUa}) × 100 = ${fmt(ratioPct, 1)}%.`,
        ],
        noteAr: 'تحذير: يُرجى دائماً التحقق من القيم النهائية حسب الإصدار المعتمد من معيار IEC 60601-1 وجهاز فحص السلامة الكهربائية المعاير.',
      };
    },
  },
  {
    id: 'battery-runtime',
    titleAr: 'زمن تشغيل بطارية الجهاز الطبي (انقطاع الكهرباء)',
    titleEn: 'Medical Backup Battery Runtime',
    categoryAr: 'الطاقة والصيانة',
    fields: [
      { key: 'capacityAh', labelAr: 'سعة البطارية', unit: 'Ah', defaultValue: 4.4, min: 0.5, step: 0.2 },
      { key: 'voltageV', labelAr: 'جهد البطارية الاسمي', unit: 'V', defaultValue: 11.1, min: 3.7, step: 0.1 },
      { key: 'loadW', labelAr: 'استهلاك الجهاز', unit: 'W', defaultValue: 18, min: 1, step: 1 },
      { key: 'healthPct', labelAr: 'كفاءة/صحة البطارية', unit: '%', defaultValue: 80, min: 20, step: 5 },
    ],
    compute: ({ capacityAh = 4.4, voltageV = 11.1, loadW = 18, healthPct = 80 }) => {
      const whTotal = capacityAh * voltageV;
      const whUsable = whTotal * (Math.max(10, Math.min(100, healthPct)) / 100);
      const hours = whUsable / Math.max(0.5, loadW);
      const wholeH = Math.floor(hours);
      const mins = Math.round((hours - wholeH) * 60);
      return {
        primaryLabelAr: 'زمن التشغيل المتوقع',
        primaryValue: `${wholeH} ساعة و ${mins} دقيقة`,
        secondary: [
          { labelAr: 'الطاقة الاسمية', value: `${fmt(whTotal, 1)} Wh` },
          { labelAr: 'الطاقة القابلة للاستخدام', value: `${fmt(whUsable, 1)} Wh` },
        ],
        formulaLtr: 'T(h) = (Ah · V · η) / P_load',
        stepsAr: [
          `نحسب الطاقة الاسمية: ${capacityAh} × ${voltageV} = ${fmt(whTotal, 1)} Wh.`,
          `نضرب في كفاءة البطارية (${healthPct}%): ${fmt(whUsable, 1)} Wh.`,
          `نقسم على قدرة الجهاز (${loadW} W): T = ${fmt(hours, 2)} ساعة.`,
        ],
        noteAr: 'في بيئة انقطاع الكهرباء المتكرر يُنصح بفحص سعة البطاريات كل 6 أشهر واستبدالها عند هبوط صحتها دون 75%.',
      };
    },
  },
];
