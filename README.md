# Ledger — Hardware Shop Daily Sales & Expenses Tracker

A simple, mobile-friendly bookkeeping web application built for a hardware shop owner to track daily sales (income) and expenses with **React**, **Tailwind CSS**, and **Supabase (PostgreSQL + Auth)**.

## Features
- **Email/Password Authentication** via Supabase Auth (with private, RLS-protected per-user data).
- **Main Dashboard**: Defaults to today's date with a date picker, 3 summary cards (Total Sales, Total Expenses, Net Profit / Balance), and a payment mode breakdown (**Cash**, **UPI**, **Card**).
- **Quick Entry Forms**: `+ Add Sale (Income)` and `+ Add Expense` with Indian Rupee (`₹`) formatting, payment mode buttons, and quick-tap presets.
- **History & Date-wise View**: Filter by Today, Yesterday, This Week, This Month, or any Specific Date, with Edit & Delete support.
- **Excel & PDF Export**: Export any daily or filtered view to `.xlsx` or `.pdf`.

## 1. Supabase Setup
1. Create a new project on [Supabase](https://supabase.com/).
2. Open **SQL Editor** in your Supabase dashboard and run the complete SQL script from [`supabase/schema.sql`](supabase/schema.sql). This creates the `transactions` table and enables **Row Level Security (RLS)** so each user can only read/write their own entries.
3. In **Project Settings -> API**, copy your **Project URL** and **anon public key**.
4. Create a `.env.local` file in the project root (never commit it to Git):
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
   *(If you adapt this project to Next.js, use `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` instead.)*

> **Tip:** If `.env.local` is not configured yet, the app automatically runs in **Local Browser Storage Mode** so you can sign up and test every feature immediately.

## 2. Run Locally
```bash
npm install
npm run dev
```

## 3. Deploy to Vercel
1. Push this repository to GitHub (`.gitignore` excludes `.env.local` and `node_modules/`).
2. Import the repository into [Vercel](https://vercel.com/).
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Project Settings -> Environment Variables**.
4. Deploy! Vercel automatically builds with `npm run build` and serves `dist/`.
