-- Save optional browser-provided location with each attendance action.
alter table public.attendance_records
  add column if not exists check_in_latitude double precision,
  add column if not exists check_in_longitude double precision,
  add column if not exists check_out_latitude double precision,
  add column if not exists check_out_longitude double precision;

alter table public.attendance_records
  drop constraint if exists attendance_check_in_coordinates,
  add constraint attendance_check_in_coordinates check (
    (check_in_latitude is null and check_in_longitude is null)
    or (check_in_latitude between -90 and 90 and check_in_longitude between -180 and 180)
  ),
  drop constraint if exists attendance_check_out_coordinates,
  add constraint attendance_check_out_coordinates check (
    (check_out_latitude is null and check_out_longitude is null)
    or (check_out_latitude between -90 and 90 and check_out_longitude between -180 and 180)
  );
