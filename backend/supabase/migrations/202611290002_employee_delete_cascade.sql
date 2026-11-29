-- Employee deletion should remove the employee's attendance rows as well.
alter table public.attendance_records
  drop constraint if exists attendance_records_account_id_fkey;

alter table public.attendance_records
  add constraint attendance_records_account_id_fkey
  foreign key (account_id)
  references public.profiles (id)
  on delete cascade;
