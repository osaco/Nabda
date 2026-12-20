# خطة العمل — مشروع «نبضة» (Nabda)

## Phase 0 — Foundation (الأساس والبنية التحتية)
- [x] **0.1 Repo Scaffold & Tooling**
- [x] **0.2 Font, Medical Theme, RTL & PWA Shell**
- [x] **0.3 Core Services (i18n, Lite Mode, Dexie DB, Storage)**
- [x] **0.4 Content Schemas & Validation**
- [x] **0.5 App Shell, UI Primitives, Attributions Page & CI**

## Phase 1 — Flashcards + Medical English + Downloads
- [x] **1.1 SRS Engine (`core/srs`)**
- [x] **1.2 Flashcards CRUD & Study Session (Basic, Cloze, Image Occlusion, CSV)**
- [x] **1.3 Medical English Glossary (70 terms, silent TTS, Daily Quiz)**
- [x] **1.4 `.nabda` Pack Builder & Downloads Center**
- [x] **1.5 Dashboard v1**

## Phase 2 — Device Library + Question Bank + Courses
- [x] **2.1 Device Library Shell & Department Home**: تجميع 14 جهازاً عبر أقسام المستشفى الـ 7 + قالب صفحة الجهاز بـ 10 تبويبات + مخطط كتلي SVG تفاعلي (يوقف حركة التدفق تلقائياً في وضع التوفير).
- [x] **2.2 Vertical Slice Devices**: إكمال **Patient Monitor** و **ESU** بالكامل مع جميع التبويبات والكتيبات كروابط خارجية فقط + 12 جهازاً مخططاً (`planned`).
- [x] **2.3 Question Bank & Mock Exams**: دعم الأنواع الخمسة (`mcq`, `tf`, `numeric`, `hotspot`, `oral`) + تعليل كل خيار + امتحان تجريبي مؤقّت + تتبع المواضيع الضعيفة (< 70%) + إرسال الأسئلة الخاطئة إلى SRS بضغطة واحدة.
- [x] **2.4 Courses & Lesson Reader**: 10 مساقات هندسة طبية + قارئ دروس بـ Markdown و KaTeX (تحميل كسول lazy) + ربط المصطلحات والأجهزة وتتبع إتمام الدروس في IndexedDB.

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
