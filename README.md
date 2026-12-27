# NIRAKAR HRMS

Responsive human resource management system built with Next.js and TypeScript, using Supabase Auth, PostgreSQL tables, and private Supabase Storage. It includes employee management, attendance, leave, payroll, recruitment, collector, reporting, and document workflows. The API is exposed through a Next.js catch-all API route that forwards requests to the existing Express handlers.

## Configure Supabase

1. Run `supabase/schema.sql` in the Supabase SQL Editor.
2. Apply the HRMS and Attendance role migrations below before creating or promoting users.
3. In Supabase **Authentication → Providers**, enable Email sign-in.
4. Copy `.env.example` to `.env.local` in the repository root and set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and the server-only `SUPABASE_SERVICE_ROLE_KEY` (or a Supabase secret key). Next.js loads root `.env.local` automatically.
5. Create the first administrator in **Authentication → Users**. The SQL trigger creates its profile as an employee by default. Promote the HRMS Super Admin in SQL Editor:

   ```sql
   update public.profiles
   set role = 'admin', hr_role = 'super_admin'
   where id = 'AUTH_USER_UUID';
   ```

6. Run `npm install`, then `npm run dev` and open `http://localhost:3000`.

For an existing database, run `backend/supabase/migrations/202611290002_employee_delete_cascade.sql` in Supabase SQL Editor to allow hard-deleting employees with attendance history.
For an existing database, run `backend/supabase/migrations/202611290003_attendance_location.sql` in Supabase SQL Editor before enabling device-location recording. Vercel deployments do not apply SQL migrations automatically. New installations get these columns from `supabase/schema.sql`.
For the HRMS company, leave, payroll, recruitment, collector, and employee-document tables, apply `backend/supabase/migrations/202612260001_hrms_multi_company.sql` to the existing Supabase database before deploying the HRMS routes. It assigns existing profiles, attendance, and backups to the `nirakar` company and can be safely re-run.
Then apply `backend/supabase/migrations/202612270001_attendance_role_separation.sql`. It adds an `attendance_managed` marker, keeps profiles with existing attendance records in the Attendance directory, and leaves future HRMS employees separate. Profiles with no attendance history cannot be classified from the database schema alone; explicitly mark known legacy Attendance employees before deploying:

```sql
update public.profiles
set attendance_managed = true
where id in ('KNOWN_ATTENDANCE_EMPLOYEE_UUID')
  and role::text = 'employee';
```

Do not mark HRMS-only employees. Do not skip the migration before deploying the role-protected API.

The service key bypasses row-level security. Keep it only in server-side `.env.local` or hosting environment variables; never add it to `NEXT_PUBLIC_*` variables or commit it. Attendance photos are uploaded to the private `attendance-photos` Storage bucket.

### Unified roles and sign-in

All roles use the same application URL and the same email/password login form. The backend reads the authenticated Supabase user and profile role; the browser does not submit a role choice.

- Attendance Admin: `role = 'admin'` with `hr_role = 'employee'`.
- Employee: `role = 'employee'` and `attendance_managed = true`.
- Super Admin: `hr_role = 'super_admin'` (the legacy `role` column may remain `admin`).
- Supervisor: `hr_role = 'department_manager'`.

Attendance Admin manages profiles marked `attendance_managed = true` through the Attendance employee endpoints. HRMS employee records use `attendance_managed = false` and remain under HRMS administration. Super Admin has read-only Attendance reports and history access; the backend rejects attendance employee changes, record corrections, backups, and settings changes for that role.

For existing accounts that need the Attendance Admin role, set `role = 'admin'` and `hr_role = 'employee'`. For existing Supervisor accounts, use `hr_role = 'department_manager'`. Do not set a role from browser input or user metadata.

## Run and deploy

- `npm run check` type-checks the app.
- `npm run build` builds the Next.js app.
- `npm start` starts the production Next.js server.

Set the same Supabase environment variables in the hosting provider, enable HTTPS, and set `NODE_ENV=production`. Set `COMPANY_TIMEZONE` to an IANA timezone if needed (default `Asia/Kathmandu`). The Supabase schema and the server API are separate from the legacy MySQL Drizzle files and scripts.

For completed attendance, both check-in and check-out photos are removed from HRMS Supabase Storage after seven days from check-out. Vercel runs the cleanup daily at 02:00 UTC, so removal can occur up to 24 hours after that seven-day mark. Set a random `CRON_SECRET` (at least 16 characters) in the deployment environment so Vercel can authorize the cleanup endpoint. The cleanup clears only the photo path fields and keeps attendance dates, times, locations, and other record data. This job does not clean photos that remain in the separate legacy Attendance Supabase project.

### Deploy to Vercel

This repository is a Next.js application. Vercel builds the App Router pages and the catch-all API route automatically. Keep the Vercel project root at the repository root; do not set it to `frontend`.

1. Push this repository to GitHub, GitLab, or Bitbucket, then import it in Vercel. Set **Root Directory** to the repository root (the folder containing `package.json` and `vercel.json`).
2. Use **Install Command** `npm install`. The repository's `vercel.json` selects the **Next.js** framework preset. Leave the Build Command and Output Directory at their Next.js defaults unless you have explicitly overridden them.
3. In **Project Settings → Environment Variables**, add `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and a random `CRON_SECRET` of at least 16 characters for Production (and Preview if preview deployments should use the same Supabase project). Add `COMPANY_TIMEZONE=Asia/Kathmandu` if needed. Keep the service role key server-only; do not use a `VITE_` prefix for any Supabase secret. Vercel sets production mode for production deployments.
4. Confirm the Supabase schema and private `attendance-photos` storage bucket are set up as described above, then deploy. After changing environment variables, redeploy so the function receives them.
5. Check `https://YOUR-DEPLOYMENT.vercel.app/` for the sign-in page, `/api/health` for the health response, and `/api/setup/status` for the Supabase setup status.

Vercel deployments use serverless functions, so requests do not share local filesystem state between invocations. This app stores attendance data and photos in Supabase, which is suitable for that model.
