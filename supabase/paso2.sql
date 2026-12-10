-- Rolpi · paso 2: clientes que llegan por el link de una marca.
-- Cómo usarlo: en Supabase abre "SQL Editor", pega todo este archivo y presiona "Run".
-- Se puede correr más de una vez sin romper nada.

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid references public.specialists (id) on delete set null, -- la marca que compartió el link
  wants_id uuid references public.specialists (id) on delete set null,    -- el especialista con quien quiere hablar
  name text not null check (char_length(name) between 1 and 80),
  phone text not null check (char_length(phone) between 8 and 30),
  email text check (char_length(email) <= 120),
  message text check (char_length(message) <= 600),
  answers jsonb not null default '{}' check (octet_length(answers::text) < 4000),
  areas text[] not null default '{}',
  created_at timestamptz not null default now()
);
alter table public.leads enable row level security;

create or replace function public.owns_specialist(sid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select sid is not null and exists (select 1 from public.specialists where id = sid and owner = auth.uid());
$$;

-- Ven la solicitud: OLPROS, quien compartió el link y el especialista con quien se quiere hablar.
drop policy if exists "leads: ven admin, quien compartió y quien recibe" on public.leads;
create policy "leads: ven admin, quien compartió y quien recibe" on public.leads
  for select to authenticated
  using (public.is_admin() or public.owns_specialist(referrer_id) or public.owns_specialist(wants_id));

-- Los clientes no tienen cuenta: solo pueden dejar su solicitud a través de esta función.
create or replace function public.submit_lead(
  p_slug text, p_wants uuid, p_name text, p_phone text, p_email text, p_message text, p_answers jsonb, p_areas text[]
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ref uuid;
  v_wants uuid;
  v_id uuid;
begin
  select id into v_ref from public.specialists where slug = p_slug and status = 'approved';
  select id into v_wants from public.specialists where id = p_wants and status = 'approved';
  insert into public.leads (referrer_id, wants_id, name, phone, email, message, answers, areas)
  values (v_ref, v_wants, left(trim(p_name), 80), left(trim(p_phone), 30), nullif(left(trim(coalesce(p_email, '')), 120), ''),
          left(coalesce(p_message, ''), 600), coalesce(p_answers, '{}'::jsonb), coalesce(p_areas, '{}'))
  returning id into v_id;
  return v_id;
end;
$$;

grant select on public.leads to authenticated;
grant execute on function public.owns_specialist(uuid) to authenticated;
grant execute on function public.submit_lead(text, uuid, text, text, text, text, jsonb, text[]) to anon, authenticated;
