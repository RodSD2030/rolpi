-- Rolpi · paso 5: seguimiento de clientes y estadísticas para administradores.
-- Cómo usarlo: en Supabase abre "SQL Editor", pega todo este archivo y presiona "Run".
-- Se puede correr más de una vez sin romper nada.

-- ───────────── Seguimiento: nuevo / contactado / cerrado ─────────────
alter table public.leads add column if not exists status text not null default 'new';
alter table public.leads drop constraint if exists leads_status_check;
alter table public.leads add constraint leads_status_check check (status in ('new', 'contacted', 'closed'));

drop policy if exists "leads: actualizan admin, quien compartió y quien recibe" on public.leads;
create policy "leads: actualizan admin, quien compartió y quien recibe" on public.leads
  for update to authenticated
  using (public.is_admin() or public.owns_specialist(referrer_id) or public.owns_specialist(wants_id))
  with check (public.is_admin() or public.owns_specialist(referrer_id) or public.owns_specialist(wants_id));
-- Solo se puede cambiar el estado; el resto de la solicitud no se toca.
grant update (status) on public.leads to authenticated;

-- ───────────── Estadísticas: quién abre y quién termina el diagnóstico ─────────────
create table if not exists public.events (
  id bigint generated always as identity primary key,
  slug text not null default '',
  kind text not null check (kind in ('open', 'start', 'done')),
  session text not null check (char_length(session) between 8 and 64),
  created_at timestamptz not null default now()
);
create unique index if not exists events_once on public.events (session, kind, slug);
alter table public.events enable row level security; -- sin políticas: nadie la lee directo

create or replace function public.track_event(p_slug text, p_kind text, p_session text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_kind not in ('open', 'start', 'done') or char_length(coalesce(p_session, '')) not between 8 and 64 then return; end if;
  if (select count(*) from public.events where created_at > now() - interval '1 hour') > 5000 then return; end if;
  insert into public.events (slug, kind, session)
  values (case when coalesce(p_slug, '') ~ '^[a-z0-9]{1,40}$' then p_slug else '' end, p_kind, p_session)
  on conflict do nothing;
end;
$$;

create or replace function public.event_stats(p_days int default 30)
returns table (slug text, opens bigint, starts bigint, dones bigint, leads bigint)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  since timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_days, 30), 365)));
begin
  if not public.is_admin() then raise exception 'No autorizado'; end if;
  return query
  with ev as (
    select e.slug,
           count(*) filter (where e.kind = 'open') as opens,
           count(*) filter (where e.kind = 'start') as starts,
           count(*) filter (where e.kind = 'done') as dones
    from public.events e where e.created_at > since group by e.slug
  ), ld as (
    select coalesce(sp.slug, '') as slug, count(*) as leads
    from public.leads l left join public.specialists sp on sp.id = l.referrer_id
    where l.created_at > since group by 1
  )
  select coalesce(ev.slug, ld.slug), coalesce(ev.opens, 0), coalesce(ev.starts, 0), coalesce(ev.dones, 0), coalesce(ld.leads, 0)
  from ev full outer join ld on ev.slug = ld.slug
  order by coalesce(ev.opens, 0) desc, coalesce(ld.leads, 0) desc;
end;
$$;

grant execute on function public.track_event(text, text, text) to anon, authenticated;
grant execute on function public.event_stats(int) to authenticated;
