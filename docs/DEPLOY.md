# دليل النشر المجاني وبناء نسخة Android APK — مشروع «نبضة»

هذا الدليل يوضح كيفية نشر **نبضة** مجاناً بالكامل (بدون أي بطاقة ائتمان أو خوادم مدفوعة) وتوليد ملف **APK** يمكن مشاركته بين هواتف الطلاب بدون إنترنت.

## 1. النشر الأساسي: Cloudflare Pages (مجاني)
1. سجّل الدخول إلى [Cloudflare Pages](https://pages.cloudflare.com/) واربط مستودع GitHub (`osaco/Nabda`).
2. استخدم الإعدادات التالية:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
   - **Node version**: `20` (متغير بيئة `NODE_VERSION=20`)
3. ملف `public/_headers` يُفعّل تلقائياً ترويسات الأمان والتخزين المؤقت المناسبة للعمل بدون إنترنت.

## 2. النشر الاحتياطي: GitHub Pages (مجاني)
1. افتح مستودعك على GitHub وانتقل إلى **Settings → Pages**.
2. تحت **Build and deployment → Source** اختر **GitHub Actions**.
3. سير عمل `.github/workflows/deploy-pages.yml` سينشر التطبيق تلقائياً عند كل `git push` على الفرع `main`.

## 3. بناء ملف Android APK مجاناً ومشاركته بدون إنترنت
1. من صفحة مستودعك على GitHub افتح تبويب **Actions**.
2. اختر **Build Offline Android APK (Capacitor)** ثم اضغط **Run workflow**.
3. بعد انتهاء البناء (حوالي 3–4 دقائق)، نزّل الملف **`nabda-android-debug-apk`** (بصيغة `.apk`).
4. يمكنك تثبيته على هواتف Android ومشاركته مع الزملاء عبر **البلوتوث أو ShareIt أو كابل USB** بدون أي إنترنت.

## 4. مشاركة المساقات والبطاقات بدون إنترنت (`.nabda`)
- من داخل التطبيق افتح **التنزيلات (Downloads)** لتصدير أو استيراد ملفات `.nabda` المضغوطة.
- كل ملف `.nabda` يُفحص تلقائياً عبر **SHA-256** و**Zod** و**DOMPurify** قبل إضافته إلى قاعدة البيانات المحلية (`IndexedDB`).
