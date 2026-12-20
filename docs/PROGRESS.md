# التقدم الحالي — مشروع «نبضة» (Nabda)

- **المرحلة الحالية**: Phase 2 — Device Library + Question Bank + Courses (مكتملة ✅)
- **آخر مهمة مكتملة**: 2.4 Courses & Lesson Reader (Lazy KaTeX) + Phase 2 Integration Tests
- **المهمة التالية**: Phase 3 — Task 3.1 Patient Monitor Simulator (`src/core/sim`)
- **نتائج الفحص (Phase 2)**:
  - `npm run typecheck`: ناجح بدون أخطاء.
  - `npm run lint`: ناجح (0 errors, 0 warnings).
  - `npm run validate:content`: ناجح (8 ملفات محتوى تشمل الأجهزة والأسئلة والمساقات والقاموس والبطاقات).
  - `npm run test`: **27/27** اختبار وحدة وتكامل ناجحة (7 ملفات اختبار).
  - `npm run build`: ناجح مع التحميل الكسول (lazy chunks) لـ KaTeX وجميع صفحات المرحلة 2.
- **فجوات معروفة (Known Gaps)**:
  - الأجهزة الـ 12 الأخرى في مكتبة الأجهزة تحمل حالة `planned` وفق خطة Vertical Slice الأولية (Patient Monitor و ESU مكتملان بالكامل).
  - مسارات المراحل 3–4 (المختبر الافتراضي، الحاسبات، الأعطال، العارض 3D، الدوائر، المشاريع) بانتظار بنائها في المرحلتين القادمتين.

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
