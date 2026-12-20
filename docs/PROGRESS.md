# التقدم الحالي — مشروع «نبضة» (Nabda)

- **المرحلة الحالية**: Phase 4 — 3D Explorer + Circuit Simulator + Arduino/ESP32 Projects (**مكتملة** ✅)
- **آخر مهمة مكتملة**: 4.3 Arduino/ESP32 Projects + Tests & Production Verification
- **المهمة التالية (NEXT)**: Phase 5 — Optional Growth (Capacitor APK Build CI / Optional Community Packs)

## ما أُنجز في المرحلة الرابعة
1. **العارض ثلاثي الأبعاد (`Explorer3DPage`)**: تحميل كسول لمكتبة `three.js` مع بديل **2D SVG** تفاعلي تلقائي في وضع التوفير أو عند غياب WebGL، ونماذج إجرائية (Procedural) لجهازي مراقب المريض وESU مع وضع التفكيك (Exploded View) وتدوير النموذج وشرح الأجزاء الداخلية.
2. **محاكي الدوائر الخفيف (`CircuitsPage`)**: 4 دوائر حيوية تفاعلية (RC LPF، RC HPF، 50 Hz Notch، Non-Inverting Op-Amp) مع مخطط SVG ومخطط الاستجابة الترددية (Bode) ورسم موجات الدخل والخرج.
3. **مشاريع Arduino وESP32 (`ProjectsPage`)**: 3 مشاريع طلابية عملية (مستشعر نبض PPG، مقياس حرارة NTC مع إنذار، مضخة حقن تعليمية بمحرك خطوي) مع قائمة قطع BOM ومخطط توصيل SVG وكود مصدري قابل للنسخ.

## أوامر التشغيل والاختبار
```bash
npm install
npm run typecheck
npm run lint
npm run validate:content
npm run test
npm run build
```
