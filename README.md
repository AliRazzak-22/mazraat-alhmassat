# مزرعة الهمسات — Whisper Woods

لعبة إدارة مزرعة وغابة ساحرة تعمل بالكامل في المتصفح، بلا خادم، وبلا إنترنت بعد أول فتح.
A browser farm / forest-mystery game: no build step, no server, offline once installed.

**اللعب:** https://alirazzak-22.github.io/mazraat-alhmassat/

## التشغيل محلياً

الملفات تُقدَّم كما هي، لكن ES modules تحتاج `http://` (وليس `file://`):

```sh
cd "C:/mazraat alhmassat"
npx serve .        # أو: python -m http.server 8080
```

## النشر على GitHub Pages

```sh
git push origin main     # ثم Settings → Pages → Branch: main / root
```

أو `gh api repos/:owner/:owner/pages -f source[branch]=main -f source[path]=/`.

## البنية

| مسار | الدور |
|---|---|
| `index.html` | بوابة التثبيت على الشاشة الرئيسية، ثم غلاف اللعبة |
| `css/style.css` | كل الواجهة: زجاجية، RTL، طبقات، شاشات صغيرة |
| `vendor/three.module.js` | Three.js r160 مخزّن داخل المشروع ليعمل بلا إنترنت |
| `js/core/` | الحالة والحفظ، الصوت المولّد، أدوات عامة |
| `js/content/` | كل الأرقام والنصوص: محاصيل، آلات، حيوانات، قصة، ألغاز |
| `js/render/` | المشهد، التجسيم، الأرض العضوية، الجسيمات، الخياطة |
| `js/game/` | المزرعة، الأرض، الحرفة، الحظيرة، المهام، الشخصية |
| `js/ui/` | شريط الأدوات، الألواح، الألغاز، الحوارات |
| `sw.js` | تخزين مسبق + خدمة بلا إنترنت (أصدر نسخة جديدة بتغيير `VER`) |

## الحفظ

التقدّم محفوظ في `localStorage` تحت مفتاح `mh.save.v1`. لبدء لعبة جديدة امسح المفتاح
أو استخدم «إعادة» داخل الإعدادات.

## التطوير

`_smoke.js` و`_look.js` و`_perf.js` (تحت `.dev/`) تشغّل كروم بلا واجهة وتختبر
41 سيناريو لعب وواجهة و PWA. من جذر المشروع:

```sh
node .dev/_smoke.js
```
