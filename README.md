# NIRAKAR ATTENDANCE

Responsive employee attendance management app with a React frontend, Express API, Supabase Auth, PostgreSQL tables, and private Supabase Storage.

## Configure Supabase

1. Run `supabase/schema.sql` in the Supabase SQL Editor.
2. In Supabase **Authentication → Providers**, enable Email and/or Phone sign-in. Phone/password sign-in requires phone auth to be enabled and configured.
3. Copy `.env.example` to `.env` and set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and the server-only `SUPABASE_SERVICE_ROLE_KEY` (or a Supabase secret key).
4. Create the administrator in **Authentication → Users**. The SQL trigger creates its profile as an employee by default. Promote it in SQL Editor, for example:

   ```sql
   update public.profiles set role = 'admin' where id = 'AUTH_USER_UUID';
   ```

5. Run `npm install`, then `npm run dev` and open `http://localhost:3000`.

The service key bypasses row-level security. Keep it only in the server `.env`; never add it to frontend variables or commit `.env`. Attendance photos are uploaded to the private `attendance-photos` Storage bucket.

## Run and deploy

- `npm run check` type-checks the app.
- `npm run build` builds the frontend and server.
- `npm start` runs the production server.

Set the same Supabase environment variables in the hosting provider, enable HTTPS, and set `NODE_ENV=production`. Set `COMPANY_TIMEZONE` to an IANA timezone if needed (default `Asia/Kathmandu`). The Supabase schema and the server API are separate from the legacy MySQL Drizzle files and scripts.

### Deploy to Vercel

This repository is a full-stack Express and Vite application. Vercel runs `api/[...path].ts` as a Function for `/api/*` requests, forwarding them to the existing Express app exported by root `index.ts`. The build copies the compiled Vite site into `public`, where Vercel serves the static files. Do not set the Vercel project root to `frontend` or use `frontend/index.html` as the output directory, since that would deploy the unbuilt `/src/main.tsx` entry point.

1. Push this repository to GitHub, GitLab, or Bitbucket, then import it in Vercel. Set **Root Directory** to the repository root (the folder containing `package.json` and `vercel.json`).
2. Use **Install Command** `npm install`. The repository's `vercel.json` sets **Framework Preset** to Express and provides the build command. If the project settings override it, use **Build Command** `npm run build && mkdir -p public && cp -R dist/public/. public/`; leave **Output Directory** unset so Vercel can deploy the Express Function as well as the files in `public/`.
3. In **Project Settings → Environment Variables**, add `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` for Production (and Preview if preview deployments should use the same Supabase project). Add `COMPANY_TIMEZONE=Asia/Kathmandu` if needed. Keep the service role key server-only; do not use a `VITE_` prefix for any Supabase secret. Vercel sets production mode for production deployments.
4. Confirm the Supabase schema and private `attendance-photos` storage bucket are set up as described above, then deploy. After changing environment variables, redeploy so the function receives them.
5. Check `https://YOUR-DEPLOYMENT.vercel.app/` for the sign-in page and `https://YOUR-DEPLOYMENT.vercel.app/api/health` for `{"status":"ok","service":"nirakar-attendance"}`. Also check `/api/setup/status`; it should return JSON (it requires the Supabase environment and schema to be ready).

Vercel deployments use serverless functions, so requests do not share local filesystem state between invocations. This app stores attendance data and photos in Supabase, which is suitable for that model.
