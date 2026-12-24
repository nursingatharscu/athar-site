# أثر — نلتقي لنرتقي ونترك أثراً

موقع عربي RTL لمشاركة التلخيصات الدراسية. الواجهة React + Vite على Vercel، والمحتوى يُدار بالكامل من **Notion** ويصل للموقع تلقائياً عبر **n8n**. لا يوجد تسجيل دخول ولا تعليقات ولا Supabase.

## كيف يعمل
Notion (المواد + التلخيصات) ← n8n (Webhook يقرأ المنشور فقط) ← `/api/catalog` (دالة Vercel بكاش دقيقة) ← الموقع

- أي تلخيص جديد يظهر خلال دقيقة تقريباً بعد تغيير Status إلى **Published**.
- لو n8n أو Notion وقعوا، الموقع يكمل بآخر نسخة محفوظة (كاش Vercel ثم المتصفح).

## قواعد Notion (داخل صفحة «أثر»)
**المواد:** اسم المادة، السنة، الترم، الترتيب.
**التلخيصات:** اسم الموضوع، English Title، المادة (Relation)، رابط Drive، التصنيف، Keywords، Status.

- Status: `Pending Review` ← `Published` ← `Archived`. لا يظهر للطلاب إلا Published.
- التصنيف: أضف الخيارات التي تريدها من Notion، وتظهر كفلتر داخل صفحة المادة.
- Keywords: كلمات عربية وإنجليزية مفصولة بفاصلة؛ البحث يطابقها مع الاسم والمصطلح الإنجليزي.
- المشرفون: أضفهم في Notion (Share) بصلاحية Can edit على صفحة «أثر».
- مادة جديدة أو ترم جديد: أضف صفاً في قاعدة «المواد».

## الإعداد (مرة واحدة)
1. في Notion: صفحة «أثر» ← ⋯ ← **Connections** ← أضف الـ Integration المستخدم في n8n (`n8n-automation`).
2. في n8n: workflow «Athar - Catalog API (Notion to JSON)» يكون Active (Published).
3. في Vercel ← Environment Variables أضف `N8N_CATALOG_URL` = رابط الـ Production Webhook (انظر `.env.example`).
4. ارفع المشروع (GitHub أو Vercel CLI): Build `pnpm build:static`، Output `dist/public`.

## تشغيل محلي
```bash
pnpm install
pnpm build:static
```
لتجربة محلية ضع `VITE_CATALOG_URL` في `.env.local` يشير لرابط الـ Webhook (n8n يسمح بالطلب لأنه GET عام).

## ملاحظات
- المفضلة محفوظة محلياً في المتصفح.
- رابط واتساب: `wa.me/201275430422` بدون رسالة جاهزة.
- معاينة PDF (PDF.js) هي المرحلة الثانية.
