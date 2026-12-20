# التقدم الحالي — مشروع «نبضة» (Nabda)

- **المرحلة الحالية**: Phase 5 — Deployment & Android APK Packaging (**جميع المراحل 0–5 مكتملة** ✅)
- **آخر مهمة مكتملة**: 5.1 & 5.2 Capacitor Android APK CI + GitHub Pages Deploy + `docs/DEPLOY.md`
- **الخطوة التالية**: نشر التطبيق على Cloudflare Pages أو GitHub Pages، وتشغيل Workflow بناء الـ APK، وبدء مراجعة المحتوى (`reviewStatus: "ai-draft"` -> `"reviewed"`) من أساتذة/طلبة الهندسة الطبية.

## ملخص المراحل المكتملة (0–5)
- **Phase 0**: البنية التحتية، خط Tajawal ذاتي الاستضافة، الهوية الطبية الداكنة (OLED)، RTL، وضع التوفير، Dexie DB، Zod، Workbox PWA.
- **Phase 1**: البطاقات التعليمية (SRS + إخفاء الصور + CSV)، قاموس المصطلحات (70 مصطلحاً + نطق + اختبار يومي)، حزم `.nabda`، مركز التنزيلات، الرئيسية.
- **Phase 2**: مكتبة الأجهزة (7 أقسام، مراقب المريض وESU كاملان بـ 10 تبويبات ومخطط SVG + 12 جهازاً مخططاً)، بنك الأسئلة (5 أنماط + امتحان تجريبي + ربط SRS)، 10 مساقات جامعية مع KaTeX كسول.
- **Phase 3**: المختبر الافتراضي (محاكي مراقب المريض + محاكي ESU مع محلل الكي وإنذار REM)، 10 حاسبات هندسية بخطوات عربية ورسوم SVG، ومحرك تتبع الأعطال (5 سيناريوهات).
- **Phase 4**: العارض ثلاثي الأبعاد (`lazy three.js` مع بديل 2D SVG تلقائي في وضع التوفير)، محاكي الدوائر الحيوية مع Bode، و3 مشاريع Arduino/ESP32.
- **Phase 5**: إعداد Capacitor + سير عمل مجاني لبناء Android APK + سير عمل نشر GitHub Pages + دليل `docs/DEPLOY.md`.

## أوامر التشغيل والاختبار
```bash
npm install
npm run typecheck
npm run lint
npm run validate:content
npm run test
npm run build
```
