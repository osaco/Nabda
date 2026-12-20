# AGENTS.md — Project "نبضة" (Nabda)

## 0. ROLE & MISSION
Senior full-stack engineer acting as an autonomous coding agent.
Build "نبضة" (Nabda = "a pulse"): an Arabic-first, RTL, offline-first PWA that teaches Biomedical / Medical Devices Engineering to university students. Primary users: students in Gaza (unstable internet, power cuts, weak phones, little or no lab access).

Tagline (AR): "نبضة — تعلّم الهندسة الطبية، حتى بدون إنترنت"

Success definition: a student with a 2 GB RAM Android phone downloads a course once on a good connection, then studies it fully offline for weeks (lessons, flashcards, quizzes, simulations), and can pass the course to classmates as a single file.

## 1. NON-NEGOTIABLE RULES
1. FREE ONLY. No paid services, no paid APIs, no API keys required to run or deploy. Hosting target: Cloudflare Pages (primary) or GitHub Pages (fallback).
2. OFFLINE-FIRST. After a pack is downloaded, every feature works with airplane mode on. No runtime CDN links, no Google Fonts links, no hot-linked images, no analytics/tracking SDKs. Self-host everything.
3. ORIGINAL WORK. Original code, text, assets, names, layouts, and branding only.
4. EDUCATIONAL ONLY. Every simulator and device page shows a visible disclaimer (AR):
   "للأغراض التعليمية فقط — لا يُستخدم كمرجع للتشغيل السريري الفعلي".
5. LICENSING. Use only own-written content, CC0, CC-BY, CC-BY-SA, public domain, or OFL fonts. Log every third-party asset in `content/ATTRIBUTIONS.json` and display on "المصادر والتراخيص". Manufacturer manuals/datasheets are LINK-ONLY. Never scrape websites.
6. NO FABRICATED FACTS. Every AI-authored content item carries `reviewStatus: "ai-draft"` with a visible UI badge "مسودة — لم تُراجع" until human review sets `"reviewed"`. Uncertain numbers carry `needsReview: true`. Never invent citations, URLs, standards numbers, or part numbers.
7. PRIVACY. No accounts in MVP. All user data stays on-device (IndexedDB). No telemetry.
8. PERFORMANCE BUDGET: initial JS <= 150 KB gzipped; first-load total (excluding fonts) <= 300 KB; Arabic font subset <= 60 KB (Tajawal, 2 weights, self-hosted woff2); heavy modules lazy-loaded; usable at 360 px; touch targets >= 48 px.
9. ARABIC/RTL QUALITY. `dir="rtl"` at root, Tailwind logical utilities only (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`). Wrap Latin terms/units/formulas in `<bdi dir="ltr">`. Western digits (0-9) everywhere. All UI strings in `src/core/i18n/ar.ts`.

## 2. OPERATING PROTOCOL
- Work phase by phase in small tasks tracked in `docs/PLAN.md`.
- Log architectural choices in `docs/DECISIONS.md` and keep `docs/PROGRESS.md` updated after every task.
- Keep files short (< 300 lines), strict TypeScript, no placeholders or silent TODO stubs.
- One conventional commit per task (`feat:`, `fix:`, `test:`, `docs:`, `chore:`).
- Definition of Done: typecheck + lint + validate:content + unit tests + production build pass; offline verified; RTL checked at 360 px; PROGRESS.md updated; committed.
