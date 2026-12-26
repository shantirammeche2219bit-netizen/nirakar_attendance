# NIRAKAR ATTENDANCE

Responsive employee attendance management app built with Next.js and TypeScript, using Supabase Auth, PostgreSQL tables, and private Supabase Storage. The API is exposed through a Next.js catch-all API route that forwards requests to the existing Express handlers.

## Configure Supabase

1. Run `supabase/schema.sql` in the Supabase SQL Editor.
2. In Supabase **Authentication → Providers**, enable Email and/or Phone sign-in. Phone/password sign-in requires phone auth to be enabled and configured.
3. Copy `.env.example` to `.env.local` in the repository root and set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and the server-only `SUPABASE_SERVICE_ROLE_KEY` (or a Supabase secret key). Next.js loads root `.env.local` automatically.
4. Create the administrator in **Authentication → Users**. The SQL trigger creates its profile as an employee by default. Promote it in SQL Editor, for example:

   ```sql
   update public.profiles set role = 'admin' where id = 'AUTH_USER_UUID';
   ```

5. Run `npm install`, then `npm run dev` and open `http://localhost:3000`.

For an existing database, run `backend/supabase/migrations/202611290002_employee_delete_cascade.sql` in Supabase SQL Editor to allow hard-deleting employees with attendance history.
For an existing database, run `backend/supabase/migrations/202611290003_attendance_location.sql` in Supabase SQL Editor before enabling device-location recording. Vercel deployments do not apply SQL migrations automatically. New installations get these columns from `supabase/schema.sql`.

The service key bypasses row-level security. Keep it only in server-side `.env.local` or hosting environment variables; never add it to `NEXT_PUBLIC_*` variables or commit it. Attendance photos are uploaded to the private `attendance-photos` Storage bucket.

### HRMS integration

The HRMS reads attendance through `GET /api/integration/attendance`. Set `NIRAKAR_ATTENDANCE_INTEGRATION_KEY` to a long random secret in this app's server environment. Configure the HRMS with `ATTENDANCE_API_BASE_URL` set to this app's origin plus `/api/integration` and `ATTENDANCE_API_KEY` set to the same secret. The endpoint returns attendance timestamps, date, profile ID, and email; HRMS matches the email to an employee record. Keep the shared key and Supabase service key server-side. The endpoint is intended for the HRMS sync and returns up to 50,000 attendance records per request.

## Run and deploy

- `npm run check` type-checks the app.
- `npm run build` builds the Next.js app.
- `npm start` starts the production Next.js server.

Set the same Supabase environment variables in the hosting provider, enable HTTPS, and set `NODE_ENV=production`. Set `COMPANY_TIMEZONE` to an IANA timezone if needed (default `Asia/Kathmandu`). The Supabase schema and the server API are separate from the legacy MySQL Drizzle files and scripts.

### Deploy to Vercel

This repository is a Next.js application. Vercel builds the App Router pages and the catch-all API route automatically. Keep the Vercel project root at the repository root; do not set it to `frontend`.

1. Push this repository to GitHub, GitLab, or Bitbucket, then import it in Vercel. Set **Root Directory** to the repository root (the folder containing `package.json` and `vercel.json`).
2. Use **Install Command** `npm install`. The repository's `vercel.json` selects the **Next.js** framework preset. Leave the Build Command and Output Directory at their Next.js defaults unless you have explicitly overridden them.
3. In **Project Settings → Environment Variables**, add `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` for Production (and Preview if preview deployments should use the same Supabase project). Add `COMPANY_TIMEZONE=Asia/Kathmandu` if needed. Keep the service role key server-only; do not use a `VITE_` prefix for any Supabase secret. Vercel sets production mode for production deployments.
4. Confirm the Supabase schema and private `attendance-photos` storage bucket are set up as described above, then deploy. After changing environment variables, redeploy so the function receives them.
5. Check `https://YOUR-DEPLOYMENT.vercel.app/` for the sign-in page, `/api/health` for the health response, and `/api/setup/status` for the Supabase setup status.

Vercel deployments use serverless functions, so requests do not share local filesystem state between invocations. This app stores attendance data and photos in Supabase, which is suitable for that model.
