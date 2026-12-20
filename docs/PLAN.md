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
- [x] **2.1 Device Library Shell & Department Home**
- [x] **2.2 Vertical Slice Devices (Patient Monitor & ESU + 12 planned)**
- [x] **2.3 Question Bank & Mock Exams (5 types, rationales, weak topics, SRS push)**
- [x] **2.4 Courses & Lesson Reader (10 courses, lazy KaTeX, IndexedDB progress)**

## Phase 3 — Virtual Lab + Calculators + Troubleshooting
- [x] **3.1 Patient Monitor Simulator**
- [x] **3.2 ESU Simulator**
- [x] **3.3 Engineering Calculators (10 calculators)**
- [x] **3.4 Troubleshooting Challenges (5 scenarios)**

## Phase 4 — 3D Explorer + Circuit Simulator (lite) + Projects
- [x] **4.1 3D Explorer (lazy three.js + 2D SVG fallback)**
- [x] **4.2 Circuit Simulator (lite)**
- [x] **4.3 Arduino/ESP32 Projects**

## Phase 5 — Deployment & Android APK Packaging
- [x] **5.1 Capacitor APK Build (Free GitHub Actions CI)**: ملف `capacitor.config.ts` وسير عمل `.github/workflows/build-apk.yml` لتوليد ملف APK مجاني للمشاركة بين الهواتف بدون إنترنت.
- [x] **5.2 Automated GitHub Pages Deploy & Cloudflare Guide**: سير عمل `.github/workflows/deploy-pages.yml` ودليل `docs/DEPLOY.md`.
