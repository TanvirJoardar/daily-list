# 🛒 বাজারের লিস্ট

প্রতিটি ইউজার নিজের অ্যাকাউন্টে লগইন করে শুধু নিজের লিস্ট ও হিস্টরি দেখতে ও বদলাতে পারে। কেউ অন্য ইউজারের কোনো তথ্য দেখতে পারে না। একই অ্যাকাউন্টে একাধিক ডিভাইসে বদল সাথে সাথে সিঙ্ক হয়।

**টেক:** React + TypeScript + Vite, ব্যাকএন্ড Supabase (লগইন + ডাটাবেস + রিয়েলটাইম), হোস্টিং Vercel।

## ১. Supabase সেটআপ (একবার)
1. [supabase.com](https://supabase.com)-এ ফ্রি প্রজেক্ট খুলুন।
2. **SQL Editor**-এ `supabase/schema.sql` ফাইলের পুরো কোড পেস্ট করে **Run** দিন। (আগের ভার্সনের টেবিল থাকলে আগে `drop table items, categories cascade;` চালিয়ে নিন।)
3. **Project Settings → API** থেকে `Project URL` ও `anon public key` কপি করুন।
4. (সহজ লগইনের জন্য) **Authentication → Providers → Email**-এ *Confirm email* বন্ধ করতে পারেন। চালু রাখলে সাইন-আপের পর ইমেইল কনফার্ম করতে হবে।

## ২. লোকালি চালান
```bash
cp .env.example .env     # তারপর .env-এ মান বসান
npm install
npm run dev
```

## ৩. GitHub → Vercel
1. প্রজেক্টটি GitHub রিপোতে পুশ করুন:
   ```bash
   git init && git add . && git commit -m "init"
   git branch -M main
   git remote add origin https://github.com/YOU/bazar-list.git
   git push -u origin main
   ```
2. [vercel.com](https://vercel.com) → **Add New → Project** → রিপো ইমপোর্ট করুন (Framework: *Vite*, অটো ডিটেক্ট হবে)।
3. **Environment Variables**-এ যোগ করুন:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. **Deploy** চাপুন। এরপর প্রতিবার `git push` করলেই অটো ডিপ্লয় হবে।

## ৪. ব্যবহার
প্রত্যেকে নিজের ইমেইল দিয়ে অ্যাকাউন্ট খুলে লগইন করবে। নতুন অ্যাকাউন্টে শুরুতে ৩টি ক্যাটাগরি (বাজার, ঘরের জিনিস, ওষুধ) নিজে থেকেই তৈরি হয়, সেগুলো এডিট বা মুছে নিজের মতো সাজানো যায়।

> **নিরাপত্তা:** ডাটাবেসের Row Level Security দিয়ে ডেটা আলাদা করা আছে, শুধু ফ্রন্টএন্ডে লুকানো নয়। `anon` কী পাবলিক হওয়াই স্বাভাবিক, এতে সমস্যা নেই। কিন্তু `service_role` কী কখনো কোডে বা Vercel-এর `VITE_` ভ্যারিয়েবলে দেবেন না।
