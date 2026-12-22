-- =====================================================================
-- Portfolio: Supabase setup
-- Supabase dashboard -> SQL Editor -> New query -> এই পুরো লেখা paste করে Run দিন।
-- বারবার চালালেও কোনো ক্ষতি নেই (আগের data মুছবে না)।
-- =====================================================================

-- ---------- 1) Tables ----------

-- admin হিসেবে যাদের অনুমতি আছে (API দিয়ে কেউ এটা পড়তে বা বদলাতে পারে না)
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admins enable row level security;

-- site-এর profile (সবসময় একটাই row: id = 'main')
create table if not exists public.profile (
  id text primary key,
  data jsonb not null default '{}'::jsonb
);

-- projects, experience, achievements, vault: সব একই ছাঁচে
create table if not exists public.projects     (id text primary key, created_at bigint not null default (extract(epoch from now()) * 1000)::bigint, data jsonb not null default '{}'::jsonb);
create table if not exists public.experience   (id text primary key, created_at bigint not null default (extract(epoch from now()) * 1000)::bigint, data jsonb not null default '{}'::jsonb);
create table if not exists public.achievements (id text primary key, created_at bigint not null default (extract(epoch from now()) * 1000)::bigint, data jsonb not null default '{}'::jsonb);
create table if not exists public.vault        (id text primary key, created_at bigint not null default (extract(epoch from now()) * 1000)::bigint, data jsonb not null default '{}'::jsonb);

-- visitor-দের comment
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  message text not null,
  approved boolean not null default false,
  reply text not null default '',
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);

-- ---------- 2) Admin চেনার function ----------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- 3) Row Level Security (কে কী পারবে) ----------

alter table public.profile      enable row level security;
alter table public.projects     enable row level security;
alter table public.experience   enable row level security;
alter table public.achievements enable row level security;
alter table public.vault        enable row level security;
alter table public.comments     enable row level security;

-- সবাই পড়তে পারে, শুধু admin লিখতে পারে
do $$
declare t text;
begin
  foreach t in array array['profile', 'projects', 'experience', 'achievements'] loop
    execute format('drop policy if exists "public read" on public.%I', t);
    execute format('drop policy if exists "admin write" on public.%I', t);
    execute format('create policy "public read" on public.%I for select using (true)', t);
    execute format('create policy "admin write" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- vault: শুধু admin (দেখা, লেখা, মোছা সবকিছু)
drop policy if exists "admin only" on public.vault;
create policy "admin only" on public.vault for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- comments
drop policy if exists "read approved" on public.comments;
drop policy if exists "visitor can post" on public.comments;
drop policy if exists "admin manage" on public.comments;
-- visitor শুধু approved comment দেখে; admin সব দেখে
create policy "read approved" on public.comments for select using (approved = true or public.is_admin());
-- visitor শুধু নতুন, অনুমোদনহীন, ঠিক মাপের comment পাঠাতে পারে
create policy "visitor can post" on public.comments for insert to anon, authenticated
  with check (
    approved = false
    and reply = ''
    and char_length(btrim(name)) between 1 and 60
    and char_length(btrim(message)) between 1 and 600
  );
-- publish, reply, মোছা: শুধু admin
create policy "admin manage" on public.comments for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin delete" on public.comments for delete to authenticated using (public.is_admin());

-- ---------- 4) API-র জন্য অনুমতি ----------

grant usage on schema public to anon, authenticated;
grant select on public.profile, public.projects, public.experience, public.achievements, public.comments to anon, authenticated;
grant insert on public.comments to anon, authenticated;
grant insert, update, delete on public.profile, public.projects, public.experience, public.achievements, public.comments to authenticated;
grant select, insert, update, delete on public.vault to authenticated;

-- ---------- 5) ফাইল রাখার জায়গা (Storage) ----------

-- public-files: project-এর ছবি ও APK (সবাই দেখতে/নামাতে পারে)
-- vault: গোপন ডকুমেন্ট (private)
insert into storage.buckets (id, name, public)
values ('public-files', 'public-files', true), ('vault', 'vault', false)
on conflict (id) do update set public = excluded.public;

drop policy if exists "admin manages files" on storage.objects;
create policy "admin manages files" on storage.objects for all to authenticated
  using (bucket_id in ('public-files', 'vault') and public.is_admin())
  with check (bucket_id in ('public-files', 'vault') and public.is_admin());
