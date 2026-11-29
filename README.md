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
