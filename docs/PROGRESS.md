# التقدم الحالي — مشروع «نبضة» (Nabda)

- **المرحلة الحالية**: Phase 3 — Virtual Lab + Calculators + Troubleshooting (**مكتملة** ✅)
- **آخر مهمة مكتملة**: 3.4 Troubleshooting Challenges + Tests & Production Verification
- **المهمة التالية (NEXT)**: Phase 4 — 3D Explorer (lazy three.js مع بديل SVG في وضع التوفير) + Circuit Simulator (lite) + Arduino/ESP32 Projects

## ما أُنجز في المرحلة الثالثة
1. **محاكي مراقب المريض (`PatientMonitorSim`)**: محرك إشارات نقي (`src/core/sim/patientMonitor.ts`) + شاشة Canvas 2D لموجات ECG Lead II و SpO2 Pleth و Respiration + حقن 5 أعطال + حدود إنذار قابلة للتعديل + إنذارات بصرية وصوتية اختيارية (Web Audio تقريب تعليمي لـ IEC 60601-1-8) + تخفيض تلقائي إلى 30 FPS في وضع التوفير.
2. **محاكي جهاز الكي الجراحي (`EsuSim`)**: أنماط Monopolar/Bipolar، موجات Pure Cut و Blend 1-3 و Coag، راسم إشارة RF على Canvas 2D، نظام إنذار قطب العودة (REM Alarm) الذي يحجب الخرج أحادي القطب تلقائياً، ووضع ESU Analyzer.
3. **الحاسبات الهندسية العشر (`CalculatorsPage`)**: 10 حاسبات هندسية طبية (RC Filter، In-Amp، CMRR، Nyquist/ADC، Defibrillator، Beer-Lambert/SpO2، IV Drip، ESU Current Density، IEC Leakage Helper، Backup Battery Runtime) مع خطوات حل عربية ورسوم بيانية SVG.
4. **تحديات تتبع الأعطال (`TroubleshootingPage`)**: محرك آلة حالة (`scenarioEngine.ts`) + 5 سيناريوهات عملية مدققة عبر Zod تبدأ بعطل SpO2 في العناية المركزة، مع تسجيل الوقت/التكلفة والتشخيص النهائي والتفسير الهندسي.

## الفجوات المعروفة (Known Gaps)
- جميع المحتويات المكتوبة بالذكاء الاصطناعي تحمل `reviewStatus: "ai-draft"` بانتظار المراجعة الأكاديمية البشرية.
- محاكي الدوائر والعارض ثلاثي الأبعاد ومشاريع Arduino/ESP32 مؤجلة للمرحلة 4 وفق الخطة.

## أوامر التشغيل والاختبار
```bash
npm install
npm run typecheck
npm run lint
npm run validate:content
npm run test
npm run build
```
