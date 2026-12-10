-- Rolpi · paso 1: especialistas, administradores de OLPROS y aprobación.
-- Cómo usarlo: en Supabase abre "SQL Editor", pega todo este archivo y presiona "Run".
-- Se puede correr más de una vez sin romper nada.

-- ───────────────────────── Administradores (OLPROS) ─────────────────────────
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

drop policy if exists "admins: cada quien ve si es admin" on public.admins;
create policy "admins: cada quien ve si es admin" on public.admins
  for select to authenticated using (user_id = auth.uid());

-- ───────────────────────── Especialistas (marcas) ─────────────────────────
create table if not exists public.specialists (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null unique references auth.users (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]{2,40}$'),
  name text not null check (char_length(name) between 1 and 80),
  specialty text not null default '',
  category text not null check (category in ('marketplaces', 'identidad', 'registro', 'crm', 'otra')),
  about text not null default '',
  services text[] not null default '{}',
  price_unit text not null default 'A la medida',
  price_amount integer check (price_amount is null or price_amount >= 0),
  links jsonb not null default '{}'::jsonb,
  portfolio text[] not null default '{}',
  testimonials jsonb not null default '[]'::jsonb,
  contact_email text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text not null default '',
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists specialists_status_idx on public.specialists (status);
alter table public.specialists enable row level security;

-- Solo OLPROS decide el estado. Si la marca edita su perfil después de un rechazo,
-- vuelve a quedar pendiente de revisión.
create or replace function public.specialists_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    if not public.is_admin() then
      new.status := 'pending';
      new.review_note := '';
      new.reviewed_at := null;
      new.reviewed_by := null;
    end if;
    return new;
  end if;

  if public.is_admin() then
    if new.status is distinct from old.status then
      new.reviewed_at := now();
      new.reviewed_by := auth.uid();
    end if;
    return new;
  end if;

  new.owner := old.owner;
  new.slug := old.slug;
  new.review_note := old.review_note;
  new.reviewed_at := old.reviewed_at;
  new.reviewed_by := old.reviewed_by;
  if old.status = 'rejected' then
    new.status := 'pending';
  else
    new.status := old.status;
  end if;
  return new;
end;
$$;

drop trigger if exists specialists_guard on public.specialists;
create trigger specialists_guard
  before insert or update on public.specialists
  for each row execute function public.specialists_guard();

drop policy if exists "specialists: aprobados son públicos" on public.specialists;
create policy "specialists: aprobados son públicos" on public.specialists
  for select to anon, authenticated using (status = 'approved');

drop policy if exists "specialists: dueño y admin ven todo lo suyo" on public.specialists;
create policy "specialists: dueño y admin ven todo lo suyo" on public.specialists
  for select to authenticated using (owner = auth.uid() or public.is_admin());

drop policy if exists "specialists: la marca se registra a sí misma" on public.specialists;
create policy "specialists: la marca se registra a sí misma" on public.specialists
  for insert to authenticated with check (owner = auth.uid());

drop policy if exists "specialists: dueño o admin editan" on public.specialists;
create policy "specialists: dueño o admin editan" on public.specialists
  for update to authenticated
  using (owner = auth.uid() or public.is_admin())
  with check (owner = auth.uid() or public.is_admin());

-- ───────────────────────── Fotos de portafolio ─────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio', 'portfolio', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "portfolio: lectura pública" on storage.objects;
create policy "portfolio: lectura pública" on storage.objects
  for select to anon, authenticated using (bucket_id = 'portfolio');

drop policy if exists "portfolio: cada marca sube a su carpeta" on storage.objects;
create policy "portfolio: cada marca sube a su carpeta" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'portfolio' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "portfolio: cada marca borra lo suyo" on storage.objects;
create policy "portfolio: cada marca borra lo suyo" on storage.objects
  for delete to authenticated
  using (bucket_id = 'portfolio' and (storage.foldername(name))[1] = auth.uid()::text);

-- ───────────────────────── Dar de alta a un administrador ─────────────────────────
-- Después de que la persona de OLPROS cree su cuenta en la app, corre esto con su correo:
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'correo@olpros.com.mx'
--   on conflict do nothing;

-- ───────────────────────── Permisos de la API ─────────────────────────
-- Supabase ya no da acceso a las tablas nuevas automáticamente: hay que concederlo.
-- (La seguridad real sigue siendo las políticas de arriba.)
grant usage on schema public to anon, authenticated;
grant select on public.specialists to anon;
grant select, insert, update on public.specialists to authenticated;
grant select on public.admins to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
