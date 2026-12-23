# Portfolio (HTML + CSS + JavaScript, Supabase দিয়ে dynamic)

React লাগে না, build করতে হয় না। ফাইলগুলো যেভাবে আছে সেভাবেই চলে।

## ফাইল কী করে
| ফাইল | কাজ |
|---|---|
| `index.html`, `style.css`, `script.js` | public site |
| `admin.html`, `admin.js`, `admin.css` | admin panel |
| `store.js` | data আনা-নেওয়া (demo বা Supabase) |
| `seed.js` | শুরুর content (আপনার পুরনো সাইটের তথ্য) |
| `supabase-config.js` | Supabase-এর url ও key বসানোর জায়গা |
| `supabase-setup.sql` | table, নিরাপত্তার নিয়ম আর ফাইলের বালতি একবারে বানায় |
| `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png` | ট্যাবের ছোট `M` আইকন |
| `theme.js` | Light/Dark মোড (পেজ আঁকার আগেই চলে, তাই ঝলকানি হয় না) |
| `og-image.png` | Facebook/LinkedIn/WhatsApp-এ লিংক শেয়ার করলে যে ছবি দেখায় (1200x630) |
| `sitemap.xml`, `robots.txt` | Google-কে সাইটের তথ্য দেয় |
| `.github/workflows/keep-alive.yml` | project pause ঠেকানোর ছোট ping (ঐচ্ছিক) |

## আগে demo হিসেবে চালিয়ে দেখুন (Supabase ছাড়া)
1. আপনার পুরনো `images` ফোল্ডার আর `Masfiq's CV.pdf` `index.html`-এর পাশে রাখুন। নাম হুবহু আগের মতো।
2. `index.html` browser-এ খুলুন। Admin-এ যেতে footer-এর **Admin** চাপুন। Demo password: `admin123`
3. Demo mode-এ সব data আর আপলোড করা ফাইল শুধু আপনার browser-এ থাকে এবং নিরাপদ না। আসল ডকুমেন্ট রাখার আগে নিচের Supabase ধাপ করুন।

## Supabase চালু করা (ধাপে ধাপে)

**১. Project বানান**
supabase.com-এ sign in করে **New project** দিন। Region হিসেবে **Singapore** নিন। Database password কোথাও লিখে রাখুন। Project তৈরি হতে এক-দুই মিনিট লাগে।

**২. SQL চালান**
বাঁ দিকের মেনু থেকে **SQL Editor** → New query। `supabase-setup.sql` ফাইলের পুরোটা paste করে **Run** দিন। "Success" দেখালে table, নিয়ম আর দুটো ফাইলের বালতি (`public-files` ও `vault`) তৈরি হয়ে গেছে। ভুলে দুবার চালালেও ক্ষতি নেই।

**৩. Admin user বানান**
**Authentication** → **Users** → **Add user** → **Create new user**। নিজের email আর শক্ত password দিন, **Auto Confirm User** চালু রাখুন।
তারপর Authentication-এর সেটিংসে (Sign In / Providers বা Settings) নতুন কারো sign-up করার অপশনটা **বন্ধ** করুন। নইলে যে কেউ account খুলে ফেলতে পারে। (বন্ধ থাকলেও অন্য কেউ admin হতে পারত না, কারণ নিচের ধাপ ৪ ছাড়া কেউ admin হয় না, তবু বন্ধ রাখাই ভালো।)

**৪. নিজেকে admin বানান**
SQL Editor-এ নতুন query খুলে এটা চালান (email নিজেরটা দিন):
```sql
insert into public.admins (user_id)
select id from auth.users where email = 'আপনার-email@example.com';
```
এরপর শুধু আপনিই লিখতে ও Vault খুলতে পারবেন।

**৫. Key বসান**
**Project Settings** → **API Keys** (বা API) থেকে দুটো জিনিস নিন:
- **Project URL** (যেমন `https://abcd1234.supabase.co`)
- **Publishable key** (পুরনো নাম `anon` key)

`supabase-config.js` খুলে `null`-এর জায়গায় বসান:
```js
window.SUPABASE_CONFIG = {
  url: 'https://abcd1234.supabase.co',
  key: 'sb_publishable_...'
};
```
Publishable key ব্রাউজারে থাকা নিরাপদ, কারণ নিরাপত্তা রাখে ধাপ ২-এর নিয়মগুলো। কিন্তু **`secret` বা `service_role` key কখনো এই ফাইলে বা সাইটে বসাবেন না।** ওটা দিয়ে সব নিয়ম পেরিয়ে সবকিছু করা যায়।

**৬. প্রথমবার চালান**
`admin.html` খুলে email-password দিয়ে ঢুকুন। **Profile** ট্যাবের নিচে **Import starter content** চাপুন। এতে আপনার project, profile আর নমুনা experience-achievement ডেটাবেসে চলে যাবে। তারপর নিজের তথ্য বসান।

**৭. Deploy**
GitHub Pages, Vercel বা Netlify-তে ফোল্ডারটা দিন। Build লাগে না।

## পরীক্ষার তালিকা (প্রথমবার)
- Admin-এ একটা project যোগ করুন, সাইটে সেটা আসে কিনা দেখুন
- Poster, screenshot আর APK আপলোড করে Details খুলুন, APK নামান
- Login ছাড়া (private window-এ) সাইট খুলুন, Vault-এর কিছু দেখা যায় না তো?
- Comment লিখুন, "Waiting" থাকে কিনা দেখুন। Admin-এ Publish করলে সাইটে আসে কিনা দেখুন (পাতা reload করতে হয়)
- Vault-এ একটা ফাইল তুলে Download করুন

## কী কী dynamic
- **Projects:** চার ধরনের (Full Project, App UI, Normal Design, System's Front End)। Details-এ পুরো বিবরণ, poster, screenshot আর APK।
- **Experience, Achievements, Profile, Comments:** সব admin থেকে বদলানো যায়।
- **Vault:** category অনুযায়ী ডকুমেন্ট, খোঁজা, Download। সাইটে কিছুই দেখায় না।
Services, My Approach, stats আর skills `index.html`-এ সরাসরি লেখা। বদলাতে চাইলে ওই ফাইলে edit করুন।

## ফাইল কীভাবে রাখা হয়
- **Project-এর ছবি ও APK:** `public-files` বালতিতে, সবাই দেখতে ও নামাতে পারে।
- **Vault:** `vault` বালতিতে, private। Download-এর সময় ৬০ সেকেন্ডের অস্থায়ী link তৈরি হয়, তাই আসল link কেউ জমিয়ে রাখতে পারে না।
- **সীমা:** Free plan-এ একটা ফাইল সর্বোচ্চ 50 MB, মোট ফাইল রাখার জায়গা 1 GB। বড় APK হলে GitHub Releases-এ তুলে তার link দিন (**Demo button link** ঘরে)।

## Project pause ঠেকানো
Free project এক সপ্তাহ নিষ্ক্রিয় থাকলে pause হয়ে যায়, তখন সাইটে project আর comment লোড হয় না। ঠেকানোর উপায়:
- সাইটের GitHub repo-তে `.github/workflows/keep-alive.yml` আছে। ফাইলের উপরের লেখা অনুযায়ী দুটো secret বানালে সপ্তাহে দুবার ছোট ping যাবে।
- আমি যাচাই করে দেখিনি যে এই ping Supabase-এর কাছে "activity" ধরা হয়। প্রথম সপ্তাহ পর dashboard-এ project **Active** আছে কিনা দেখে নিন। pause হয়ে গেলে dashboard থেকে **Restore** চাপুন।
- GitHub বহুদিন repo-তে কিছু না ঘটলে schedule বন্ধ করে দিতে পারে।
- নিশ্চিন্ত থাকতে চাইলে Pro plan (মাসে $25)।

## জানা রাখুন
- Comment form-এ spam ঠেকানোর শুধু একটা ছোট অপেক্ষার সময় (browser-এ) আর লেখার মাপের সীমা আছে। বেশি spam এলে CAPTCHA লাগবে।
- Contact form আগের মতোই FormSubmit দিয়ে আপনার Gmail-এ যায়। প্রথমবার activation email এলে confirm করুন।
- সাইট খোলা থাকা অবস্থায় নতুন comment নিজে থেকে আসে না, পাতা reload করতে হয়।

## Light / Dark মোড
- প্রথমবার ভিজিটরের ফোন/কম্পিউটারের থিম অনুসরণ করে। নেভবারের চাঁদ/সূর্য বাটনে চাপলে নিজে বেছে নিতে পারে, পছন্দটা ওই ব্রাউজারে মনে থাকে।
- Admin প্যানেলেও একই বাটন আছে।

## SEO: ডোমেইন বসানো (একবারের কাজ)
> এখন `https://masfiq-rahman-misha.vercel.app/` বসানো আছে। অন্য ডোমেইনে গেলে নিচের ধাপ আবার করুন।

সাইট হোস্ট করে ডোমেইন পাওয়ার পর `YOUR-DOMAIN.com` লেখাটা **index.html, sitemap.xml, robots.txt**-এ নিজের ডোমেইন দিয়ে বদলান (VS Code-এ Ctrl+Shift+H → "Replace in Files")।
উদাহরণ: `masfiq.vercel.app` হলে `https://YOUR-DOMAIN.com/` → `https://masfiq.vercel.app/`।

তারপর:
1. Google Search Console-এ সাইট যোগ করে `sitemap.xml` জমা দিন।
2. শেয়ার প্রিভিউ দেখতে Facebook Sharing Debugger বা LinkedIn Post Inspector-এ লিংক দিন।

জানা রাখুন:
- Title, description, canonical, JSON-LD আপনি Admin > Profile বদলালে ব্রাউজারে নিজে আপডেট হয় (Google JavaScript চালায়, তাই ঠিক ধরে)। কিন্তু Facebook/WhatsApp/LinkedIn JavaScript চালায় না, তারা `index.html`-এর লেখা মান দেখে। Profile-এর নাম/পদবি বদলালে `index.html`-এর `<title>` আর `og:`/`twitter:` লাইনও হাতে বদলে নিন।
- Projects, Experience ইত্যাদি JavaScript দিয়ে আসে। Google সাধারণত এগুলো পড়তে পারে, তবে নিশ্চিত নয়। এজন্য Search Console-এ "URL Inspection" দিয়ে দেখে নিন।
- `og-image.png` সাধারণ ডিজাইনের ছবি। চাইলে নিজের ছবি/ডিজাইন দিয়ে একই নামে বদলে দিন।
- `admin.html`-এ `noindex` আছে, তাই Google-এ আসবে না।
