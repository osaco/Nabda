# التقدم الحالي — مشروع «نبضة» (Nabda)

- **المرحلة الحالية**: Phase 1 — Flashcards + Medical English + Downloads (مكتملة ✅)
- **آخر مهمة مكتملة**: 1.5 Dashboard v1 & Phase 1 Integration Tests
- **المهمة التالية**: Phase 2 — Task 2.1 Device Library Shell & Department Home
- **نتائج الفحص (Phase 1)**:
  - `npm run typecheck`: ناجح بدون أخطاء.
  - `npm run lint`: ناجح (0 errors, 0 warnings).
  - `npm run validate:content`: ناجح (3 ملفات محتوى تشمل 70 مصطلحاً ومجموعة بطاقات تأسيسية).
  - `npm run build:packs`: ناجح (`biomedical-core-v1.nabda` بحجم 15.9 KB + `public/packs/manifest.json`).
  - `npm run test`: **24/24** اختبار وحدة وتكامل ناجحة (6 ملفات اختبار: SRS، `.nabda` round-trip مع حفظ التقدم، Schemas، Core، App Shell، و Phase 1 UI).
  - `npm run build`: ناجح مع توليد `dist/sw.js` (precache 28 عنصراً؛ مجلد `packs/**` مستثنى من precache حسب السياسة).
  - **ميزانية الأداء**:
    - حجم JS الأولي مضغوطاً (gzip): **119.3 KB** (الحد الأقصى 150 KB)، مع تحميل كسول (lazy chunks) لصفحات البطاقات والقاموس والتنزيلات.
    - خط Tajawal المستضاف محلياً: **38.5 KB** (الحد الأقصى 60 KB).
- **فجوات معروفة (Known Gaps)**:
  - مسارات المراحل 2–4 لا تزال صفحات مؤقتة ريثما تُبنى في مراحلها.
  - استيراد ملفات `.apkg` الخاصة بـ Anki مؤجل للمرحلة 5 حسب الخطة (استيراد CSV/TSV و `.nabda` يعملان بالكامل الآن).

## أوامر التشغيل والاختبار
```bash
npm install
npm run dev              # تشغيل خادم التطوير
npm run typecheck        # فحص TypeScript الصارم
npm run lint             # فحص ESLint
npm run validate:content # التحقق من ملفات المحتوى بمخططات Zod
npm run build:packs      # بناء حزم .nabda وفهرس التنزيلات
npm run test             # تشغيل اختبارات Vitest
npm run build            # التحقق + بناء الحزم + بناء نسخة الإنتاج مع PWA
```
