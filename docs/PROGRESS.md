# التقدم الحالي — مشروع «نبضة» (Nabda)

- **المرحلة الحالية**: Phase 0 — Foundation (مكتملة ✅)
- **آخر مهمة مكتملة**: 0.5 App Shell, UI Primitives, Attributions Page & CI
- **المهمة التالية**: Phase 1 — Task 1.1 SRS Engine (`src/core/srs`)
- **نتائج الفحص (Phase 0)**:
  - `npm run typecheck`: ناجح بدون أخطاء.
  - `npm run lint`: ناجح بدون تحذيرات أو أخطاء.
  - `npm run validate:content`: ناجح (`content/ATTRIBUTIONS.json`).
  - `npm run test`: 13/13 اختبار وحدة وواجهة ناجحة (3 ملفات).
  - `npm run build`: ناجح مع توليد `dist/sw.js` و `dist/manifest.webmanifest` (precache 21 عنصراً للـ App Shell فقط).
  - **ميزانية الأداء**:
    - حجم JS الأولي مضغوطاً (gzip): **116.2 KB** (الحد الأقصى 150 KB).
    - إجمالي التحميل الأول بدون الخطوط (gzip): **~121 KB** (الحد الأقصى 300 KB).
    - خط Tajawal المستضاف محلياً (وزنان 400 و 700، عربي + لاتيني): **38.5 KB** (الحد الأقصى 60 KB).
- **فجوات معروفة (Known Gaps)**:
  - مسارات المراحل 1–4 تعرض صفحات مؤقتة (`ModulePlaceholderPage`) ريثما تُبنى في مراحلها المحددة.
  - على Node 18 قد يتطلب `vite-plugin-pwa` المتغير `NODE_OPTIONS=--experimental-global-webcrypto` عند البناء؛ بينما يعمل مباشرة بدون أي خيارات على Node 20+ (المعتمد في GitHub Actions و Cloudflare Pages).

## أوامر التشغيل والاختبار
```bash
npm install
npm run dev              # تشغيل خادم التطوير
npm run typecheck        # فحص TypeScript الصارم
npm run lint             # فحص ESLint
npm run validate:content # التحقق من ملفات المحتوى بمخططات Zod
npm run test             # تشغيل اختبارات Vitest
npm run build            # التحقق + بناء نسخة الإنتاج مع PWA
```
