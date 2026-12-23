# Supabase Setup & Admin Security Guide — Eagle Groups

Follow these steps to connect the Eagle Groups website and `/admin` panel to Supabase with **Role-Based Access Control (Super Admin & Editor)** enforced strictly by **PostgreSQL Row Level Security (RLS)** on every table and storage bucket.

> **Security Rule:** Never put your **`service_role`** key or any password inside frontend code or Git. `.env.local` only ever holds `VITE_SUPABASE_URL` and the public `VITE_SUPABASE_ANON_KEY`.

---

## Step 1: Create a Supabase Project
1. Go to https://supabase.com/dashboard and create a new project (e.g. `eagle-groups`, region **South Asia — Mumbai**).

## Step 2: Disable Public Sign-Ups & Configure Password Reset URL
1. Go to **Authentication → Providers / Settings** and turn **OFF** *"Allow new users to sign up"*.
2. Go to **Authentication → URL Configuration**:
   - Set **Site URL** to your live domain (or `http://localhost:5173` while testing locally).
   - Add `http://localhost:5173/admin` and `https://YOUR_DOMAIN/admin` to **Redirect URLs** so *"Forgot password"* links work smoothly.

## Step 3: Run the Numbered Database Migrations (in order!)
Open **SQL Editor → New query** in Supabase and run:
1. [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) — creates core tables, base RLS, and initial seed data.
2. [`supabase/migrations/002_admin_panel_rbac_and_cms.sql`](supabase/migrations/002_admin_panel_rbac_and_cms.sql) — adds `internal_notes`, `is_published` toggles, `site_home_content`, `media_library`, and `site-media` storage bucket.
3. [`supabase/migrations/003_enterprise_admin_suite.sql`](supabase/migrations/003_enterprise_admin_suite.sql) — upgrades to 4 roles (`super_admin`, `admin`, `content_manager`, `enquiry_manager`), `companies`, `about_content`, `feedback`, `brochures`, `banners`, `seo_settings`, `page_views`, `activity_logs`, PDF brochure Storage support, and strict RLS.

Both migrations are idempotent and safe to re-run.

## Step 4: Create the First Super Admin
1. Go to **Authentication → Users → Add user → Create new user**.
2. Enter your email (e.g. `lingam@eaglegroupsindia.com`) and a strong password, check **Auto Confirm User**, and click **Create user**.
3. Run this SQL in **SQL Editor** (replace the email with yours):

```sql
INSERT INTO public.admin_users (user_id, email, role)
SELECT id, email, 'super_admin'
FROM auth.users
WHERE email = 'lingam@eaglegroupsindia.com'
ON CONFLICT (user_id) DO UPDATE SET role = 'super_admin';
```

## Step 5: Configure Environment Variables
Copy `.env.example` to `.env.local` in the project root:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
```

Restart `npm run dev`. On Netlify/Vercel, add those same two variables in **Environment Variables** and redeploy.

## Step 6: Add an Editor (Optional)
1. Create the Editor's Auth account in **Authentication → Users → Add user** (check **Auto Confirm User**).
2. Sign in to `/admin` as your **Super Admin**, open **Users**, enter the Editor's email, select **Editor**, and click **Grant access**.

---

## Step 7: Security Verification Tests (Run Once Connected)

### Test A — Logged-out (`anon`) users CANNOT read private data
```powershell
$url = "https://YOUR_PROJECT_ID.supabase.co/rest/v1/enquiries?select=*"
$key = "YOUR_PUBLIC_ANON_KEY"
Invoke-RestMethod -Uri $url -Headers @{ apikey = $key; Authorization = "Bearer $key" }
```
**Expected:** `401`/`403` permission denied (and `media_library` / `admin_users` also return denied / empty).

### Test B — Editors CANNOT manage users
Sign in as an **Editor** user and attempt either:
1. Calling `POST /rest/v1/rpc/admin_add_user_by_email` with the Editor's JWT → **Expected:** `42501 Forbidden: only Super Admins can manage users.`
2. Inserting/updating/deleting rows in `public.admin_users` with the Editor's JWT → **Expected:** rejected by RLS (`new row violates row-level security policy`).
3. Reading `public.admin_users` as an Editor → **Expected:** returns **only their own row**, never other admins.
