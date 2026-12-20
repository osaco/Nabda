# خطة العمل — مشروع «نبضة» (Nabda)

## Phase 0 — Foundation (الأساس والبنية التحتية)
- [x] **0.1 Repo Scaffold & Tooling**: إنشاء هيكلية المشروع الكاملة، `package.json`، TypeScript Strict، ESLint، Prettier، Vitest، وملفات التوثيق (`AGENTS.md`, `PLAN.md`, `PROGRESS.md`, `DECISIONS.md`, `CONTENT_GUIDE.md`).
- [x] **0.2 Font, Medical Theme, RTL & PWA Shell**: استضافة خط **Tajawal** محلياً (وزنان 400 و 700 بصيغة woff2 بحجم 38.5 KB ≤ 60 KB)، نظام ألوان طبي داكن OLED افتراضياً + وضع فاتح بتباين ≥ 4.5:1، إعداد RTL كامل، `vite-plugin-pwa` (Workbox) لتخزين App Shell فقط، أيقونات التطبيق، وملف `public/_headers` لـ Cloudflare Pages.
- [x] **0.3 Core Services (i18n, Lite Mode, Dexie DB, Storage)**: ملف الترجمة `src/core/i18n/ar.ts`، متجر وضع التوفير، قاعدة بيانات IndexedDB عبر Dexie، وخدمة Storage API.
- [x] **0.4 Content Schemas & Validation**: مخططات Zod لجميع كيانات المحتوى في `src/core/schemas/content.ts` + سكربت `scripts/validate-content.ts` + `content/ATTRIBUTIONS.json`.
- [x] **0.5 App Shell, UI Primitives, Attributions Page & CI**: مكونات UI الأساسية، تخطيط التطبيق RTL للموبايل، HashRouter، صفحة «المصادر والتراخيص»، ErrorBoundary، وملف GitHub Actions CI.

## Phase 1 — Flashcards + Medical English + Downloads
- [x] **1.1 SRS Engine (`core/srs`)**: خوارزمية التكرار المتباعد النقية مع ساعة قابلة للحقن واختبارات وحدة شاملة + كشف الكلمات الصعبة (Leeches) + استيراد/تصدير CSV/TSV.
- [x] **1.2 Flashcards CRUD & Study Session**: إنشاء/تعديل المجموعات والبطاقات (Basic, Cloze, Image Occlusion)، محرر وعارض إخفاء الصور بـ SVG وإحداثيات 0..1، جلسة المراجعة بالأزرار الأربعة ومعاينة الفاصل الزمني، اختصارات لوحة المفاتيح (`Space`, `1-4`)، والحدود اليومية القابلة للتعديل.
- [x] **1.3 Medical English Glossary**: قاموس 70 مصطلحاً طبياً هندسياً مع بحث، تبديل الشرح AR/EN، نطق `speechSynthesis` صامت عند عدم التوفر، تحويل لبطاقات EN↔AR، واختبار يومي من 10 مصطلحات (MCQ + كتابة).
- [x] **1.4 `.nabda` Pack Builder & Downloads Center**: سكربت `scripts/build-packs.ts` (حزمة `biomedical-core-v1.nabda` بحجم 15.9 KB)، فحص SHA-256 و Zod و DOMPurify عند الاستيراد، مركز التنزيلات بشريط تقدم، الاستيراد بالسحب والإفلات، والتصدير/المشاركة عبر `navigator.share` أو التنزيل مع حفظ تقدم SRS.
- [x] **1.5 Dashboard v1**: لوحة التحكم بالبطاقات المستحقة، الكلمات الصعبة، سلسلة الأيام، الحزم المثبتة، مساحة التخزين، وزر بدء المراجعة المباشر.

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
