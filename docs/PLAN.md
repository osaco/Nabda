# خطة العمل — مشروع «نبضة» (Nabda)

## Phase 0 — Foundation (الأساس والبنية التحتية)
- [x] **0.1 Repo Scaffold & Tooling**: إنشاء هيكلية المشروع الكاملة، `package.json`، TypeScript Strict، ESLint، Prettier، Vitest، وملفات التوثيق (`AGENTS.md`, `PLAN.md`, `PROGRESS.md`, `DECISIONS.md`, `CONTENT_GUIDE.md`).
  - *Acceptance*: `npm run typecheck` و `npm run lint` يعملان بدون أخطاء.
- [x] **0.2 Font, Medical Theme, RTL & PWA Shell**: استضافة خط **Tajawal** محلياً (وزنان 400 و 700 بصيغة woff2 بحجم 38.5 KB ≤ 60 KB)، نظام ألوان طبي داكن OLED افتراضياً + وضع فاتح بتباين ≥ 4.5:1، إعداد RTL كامل، `vite-plugin-pwa` (Workbox) لتخزين App Shell فقط، أيقونات التطبيق، وملف `public/_headers` لـ Cloudflare Pages.
  - *Acceptance*: التطبيق قابل للتثبيت كـ PWA، يعمل أوفلاين، حجم الخط ≤ 60 KB، ولا توجد أي روابط CDN خارجية.
- [x] **0.3 Core Services (i18n, Lite Mode, Dexie DB, Storage)**: ملف الترجمة `src/core/i18n/ar.ts`، متجر وضع التوفير (مفعّل افتراضياً + شرح أول تشغيل + تبديل الثيم)، قاعدة بيانات IndexedDB عبر Dexie، وخدمة Storage API (`persist` و `estimate`).
  - *Acceptance*: اختبارات الوحدة لمتجر وضع التوفير وقاعدة البيانات تمر بنجاح.
- [x] **0.4 Content Schemas & Validation**: كتابة مخططات Zod لجميع كيانات المحتوى في `src/core/schemas/content.ts` + سكربت `scripts/validate-content.ts` + ملف `content/ATTRIBUTIONS.json`.
  - *Acceptance*: `npm run validate:content` يفشل تلقائياً على أي ملف غير صالح ويمر على ملفات المشروع الصحيحة.
- [x] **0.5 App Shell, UI Primitives, Attributions Page & CI**: مكونات UI الأساسية بأزرار لمس ≥ 48 px وخصائص Tailwind المنطقية فقط، تخطيط التطبيق مع شريط تنقل سفلي للموبايل، HashRouter، صفحة «المصادر والتراخيص»، ErrorBoundary، وملف GitHub Actions CI.
  - *Acceptance*: RTL سليم على عرض 360 px، `typecheck + lint + validate:content + test + build` جميعها خضراء، وحجم JS الأولي 116.2 KB gzipped (≤ 150 KB).

## Phase 1 — Flashcards + Medical English + Downloads
- [ ] **1.1 SRS Engine (`core/srs`)**: خوارزمية التكرار المتباعد النقية مع ساعة قابلة للحقن واختبارات وحدة شاملة + كشف الكلمات الصعبة (Leeches).
- [ ] **1.2 Flashcards CRUD & Study Session**: إنشاء/تعديل المجموعات والبطاقات (Basic, Cloze, Image Occlusion)، جلسة المراجعة بالأزرار الأربعة ومعاينة الفاصل الزمني، اختصارات لوحة المفاتيح، وتصدير/استيراد CSV.
- [ ] **1.3 Medical English Glossary**: قاموس ≥ 60 مصطلحاً طبياً هندسياً مع بحث، نطق `speechSynthesis` صامت عند عدم التوفر، تحويل لبطاقات، واختبار يومي من 10 مصطلحات.
- [ ] **1.4 `.nabda` Pack Builder & Downloads Center**: سكربت `scripts/build-packs.ts`، فحص SHA-256 و Zod و DOMPurify عند الاستيراد، مركز التنزيلات، التصدير والمشاركة عبر `navigator.share` أو التنزيل.
- [ ] **1.5 Dashboard v1**: لوحة التحكم (البطاقات المستحقة، سلسلة الأيام، مساحة التخزين، التنزيلات المتاحة).

## Phase 2 — Device Library + Question Bank + Courses
- [ ] **2.1 Device Library Shell & Department Home**: تجميع الأجهزة حسب أقسام المستشفى + قالب صفحة الجهاز (10 تبويبات) + مخطط كتلي SVG تفاعلي.
- [ ] **2.2 Vertical Slice Devices**: إكمال **Patient Monitor** و **ESU** بالكامل + صفحات مخططة (`planned`) لباقي الأجهزة.
- [ ] **2.3 Question Bank & Mock Exams**: أنواع الأسئلة (MCQ, T/F, Numeric, Hotspot, Oral) + تعليل كل خيار خاطئ + تتبع المواضيع الضعيفة وربطها بالـ SRS.
- [ ] **2.4 Courses & Lesson Reader**: قارئ الدروس بـ Markdown + KaTeX (lazy) مع ربط المصطلحات والأجهزة والمجموعات وتتبع التقدم.

## Phase 3 — Virtual Lab + Calculators + Troubleshooting
- [ ] **3.1 Patient Monitor Simulator**: محرك إشارات نقي (`core/sim`) + رسام Canvas 2D + أعطال + إنذارات تقريبية لمعيار IEC 60601-1-8.
- [ ] **3.2 ESU Simulator**: وضع Monopolar/Bipolar، موجات Cut/Coag/Blend، دورة العمل، إنذار قطب العودة، ووضع ESU Analyzer.
- [ ] **3.3 Engineering Calculators**: 10 حاسبات هندسية في `core/calc` مع خطوات حل عربية مفصلة ورسوم بيانية تفاعلية.
- [ ] **3.4 Troubleshooting Challenges**: محرك سيناريوهات (State Machine) + ≥ 5 سيناريوهات عملية تبدأ بعطل SpO2 في العناية المركزة.

## Phase 4 — 3D Explorer + Circuit Simulator (lite) + Projects
- [ ] **4.1 3D Explorer (lazy three.js)** مع بديل 2D SVG تلقائي في وضع التوفير أو غياب WebGL.
- [ ] **4.2 Circuit Simulator (lite)**: دوائر بارامترية مع منزلقات ورسوم Bode/موجات.
- [ ] **4.3 Arduino/ESP32 Projects**: مشاريع طلابية بمخططات SVG وكود نظيف.

## Phase 5 — Optional Growth
- [ ] **5.1 Capacitor APK Build (Free CI)** للمشاركة بين الهواتف بدون إنترنت.
- [ ] **5.2 Optional Sync / Community Packs / `.apkg` Import**.
