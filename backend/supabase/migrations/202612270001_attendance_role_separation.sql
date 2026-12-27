-- Keep the legacy Attendance employee directory separate from HRMS profiles.
-- Existing users with attendance history retain access; profiles without an
-- attendance record remain separate so HRMS employees are not merged by guess.
alter table public.profiles
  add column if not exists attendance_managed boolean not null default false;

update public.profiles
set attendance_managed = true
where role::text = 'employee'
  and attendance_managed = false
  and exists (
    select 1 from public.attendance_records r where r.account_id = public.profiles.id
  );

create index if not exists profiles_attendance_managed_idx
  on public.profiles(company_id, attendance_managed, active)
  where attendance_managed = true;
