alter table public.profiles add column if not exists photo_path text;
alter table public.profiles add column if not exists hr_imported_at timestamptz;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('employee-photos', 'employee-photos', false, 1500000,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
