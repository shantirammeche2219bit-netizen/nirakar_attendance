-- NIRAKAR Attendance schema for Supabase (PostgreSQL).
-- Supabase Auth owns auth.users and handles passwords/sessions. Do not create
-- or write to auth.users directly; create users through Supabase Auth.

create extension if not exists pgcrypto;

create type public.account_role as enum ('admin', 'employee');
create type public.attendance_status as enum ('present', 'incomplete');
create type public.backup_created_by as enum ('admin', 'scheduled');

-- One profile per Supabase Auth user. Set roles only from trusted server code.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  mobile text unique,
  name text not null,
  role public.account_role not null default 'employee',
  attendance_managed boolean not null default false,
  designation text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_mobile_format check (mobile ~ '^\+?[0-9]{7,16}$'),
  constraint profiles_name_length check (char_length(trim(name)) between 1 and 160),
  constraint profiles_designation_length check (designation is null or char_length(designation) <= 120)
);

create table public.attendance_records (
  id bigint generated always as identity primary key,
  account_id uuid not null references public.profiles(id) on delete cascade,
  attendance_date date not null,
  check_in_at timestamptz,
  check_in_photo_path text,
  check_in_latitude double precision,
  check_in_longitude double precision,
  check_out_at timestamptz,
  check_out_photo_path text,
  check_out_latitude double precision,
  check_out_longitude double precision,
  worked_minutes integer,
  status public.attendance_status not null default 'incomplete',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint attendance_account_date_unique unique (account_id, attendance_date),
  constraint attendance_check_in_coordinates check ((check_in_latitude is null and check_in_longitude is null) or (check_in_latitude between -90 and 90 and check_in_longitude between -180 and 180)),
  constraint attendance_check_out_coordinates check ((check_out_latitude is null and check_out_longitude is null) or (check_out_latitude between -90 and 90 and check_out_longitude between -180 and 180)),
  constraint attendance_worked_minutes_nonnegative check (worked_minutes is null or worked_minutes >= 0)
);

create index attendance_records_date_idx on public.attendance_records (attendance_date desc);
create index attendance_records_account_date_idx on public.attendance_records (account_id, attendance_date desc);

-- Backup payloads are compressed JSON encoded as base64, matching the app's
-- current backup format. Restrict access to server-side service-role code.
create table public.backup_snapshots (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  created_by public.backup_created_by not null,
  compressed_json text not null,
  byte_length bigint not null check (byte_length >= 0)
);

create index backup_snapshots_created_at_idx on public.backup_snapshots (created_at desc);

create function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
create trigger attendance_records_set_updated_at before update on public.attendance_records
for each row execute function public.set_updated_at();

-- Create a profile automatically when Supabase Auth creates a user. Auth
-- metadata may provide name/mobile; role is always employee by default.
create function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, mobile, name)
  values (
    new.id,
    coalesce(new.phone, new.raw_user_meta_data ->> 'mobile'),
    coalesce(new.raw_user_meta_data ->> 'name', 'New user')
  );
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_auth_user();

alter table public.profiles enable row level security;
alter table public.attendance_records enable row level security;
alter table public.backup_snapshots enable row level security;

-- Helpers avoid recursive profile policy lookups. Use service role only on
-- the trusted backend; never expose the service-role key in the browser.
create function public.current_user_is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin' and p.active
  );
$$;

create policy "Users can read their active profile; admins read all"
on public.profiles for select to authenticated
using ((id = (select auth.uid()) and active) or public.current_user_is_admin());

create policy "Admins can insert profiles"
on public.profiles for insert to authenticated
with check (public.current_user_is_admin());

create policy "Admins can update profiles"
on public.profiles for update to authenticated
using (public.current_user_is_admin())
with check (public.current_user_is_admin());

create policy "Employees read own attendance; admins read all"
on public.attendance_records for select to authenticated
using (account_id = (select auth.uid()) or public.current_user_is_admin());

create policy "Employees insert own attendance; admins insert all"
on public.attendance_records for insert to authenticated
with check (account_id = (select auth.uid()) or public.current_user_is_admin());

create policy "Employees update own attendance; admins update all"
on public.attendance_records for update to authenticated
using (account_id = (select auth.uid()) or public.current_user_is_admin())
with check (account_id = (select auth.uid()) or public.current_user_is_admin());

create policy "Admins manage backups"
on public.backup_snapshots for all to authenticated
using (public.current_user_is_admin())
with check (public.current_user_is_admin());

-- Attendance photos should live in a private Supabase Storage bucket called
-- attendance-photos. Store object paths in *_photo_path columns (never base64).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('attendance-photos', 'attendance-photos', false, 1500000, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Users can read own attendance photos; admins read all"
on storage.objects for select to authenticated
using (
  bucket_id = 'attendance-photos'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or public.current_user_is_admin()
  )
);

create policy "Users can upload own attendance photos; admins upload all"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'attendance-photos'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or public.current_user_is_admin()
  )
);

create policy "Users can delete own attendance photos; admins delete all"
on storage.objects for delete to authenticated
using (
  bucket_id = 'attendance-photos'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or public.current_user_is_admin()
  )
);
