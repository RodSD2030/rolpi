-- Rolpi · paso 6: avisos al celular y recordatorios.
-- Antes de correrlo, cambia PON_AQUI_EL_SECRETO por la misma frase que ya usaste en el paso 3 (NOTIFY_SECRET en Netlify).
-- Se puede correr más de una vez sin romper nada. Si un aviso falla, lo demás se guarda igual.

-- ───────────────────────── Aparatos que aceptaron avisos ─────────────────────────
create table if not exists public.push_subs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index if not exists push_subs_user_idx on public.push_subs (user_id);
alter table public.push_subs enable row level security;
-- Sin políticas: nadie la lee ni la escribe directo; solo las funciones de abajo.

create table if not exists public.push_log (
  user_id uuid not null references auth.users (id) on delete cascade,
  sent_at timestamptz not null default now()
);
create index if not exists push_log_idx on public.push_log (user_id, sent_at desc);
alter table public.push_log enable row level security;

-- Si el mismo aparato cambia de cuenta, el aviso pasa a la cuenta nueva.
create or replace function public.save_push_sub(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'No autorizado'; end if;
  if p_endpoint !~ '^https://' or char_length(p_endpoint) > 1000 then raise exception 'Datos inválidos'; end if;
  insert into public.push_subs (user_id, endpoint, p256dh, auth)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth;
end;
$$;

create or replace function public.remove_push_sub(p_endpoint text)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.push_subs where endpoint = p_endpoint and user_id = auth.uid();
$$;

grant execute on function public.save_push_sub(text, text, text) to authenticated;
grant execute on function public.remove_push_sub(text) to authenticated;

-- ───────────────────────── Envío ─────────────────────────
create extension if not exists pg_net with schema extensions;

create or replace function public.rolpi_push(p_users uuid[], p_title text, p_body text, p_mood text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare subs jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object('endpoint', endpoint, 'keys', jsonb_build_object('p256dh', p256dh, 'auth', auth))), '[]'::jsonb)
    into subs from public.push_subs where user_id = any (p_users);
  if jsonb_array_length(subs) = 0 then return; end if;
  perform net.http_post(
    url := 'https://rolpi.netlify.app/.netlify/functions/push',
    body := jsonb_build_object('subs', subs, 'title', p_title, 'body', p_body, 'mood', p_mood, 'url', '/'),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-secret', 'PON_AQUI_EL_SECRETO')
  );
  insert into public.push_log (user_id) select distinct user_id from public.push_subs where user_id = any (p_users);
exception when others then
  null; -- un aviso que falla nunca debe impedir que se guarde algo
end;
$$;

-- ───────────────────────── Avisos al momento ─────────────────────────
create or replace function public.trg_push_lead()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare uids uuid[];
begin
  select coalesce(array_agg(distinct u), '{}') into uids from (
    select user_id as u from public.admins
    union select owner from public.specialists where id in (new.referrer_id, new.wants_id)
  ) t;
  perform public.rolpi_push(uids, 'Rolpi: cliente nuevo', new.name || ' dejó sus datos. Escríbele cuando puedas.', 'alert');
  return null;
end;
$$;
drop trigger if exists push_lead on public.leads;
create trigger push_lead after insert on public.leads for each row execute function public.trg_push_lead();

create or replace function public.trg_push_specialist()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare admins uuid[];
begin
  select coalesce(array_agg(user_id), '{}') into admins from public.admins;
  if tg_op = 'INSERT' then
    perform public.rolpi_push(admins, 'Rolpi: marca por revisar', new.name || ' quiere sumarse a la red.', 'alert');
  elsif new.status is distinct from old.status then
    if new.status = 'approved' then
      perform public.rolpi_push(array[new.owner], 'Rolpi: ya estás en la red', 'OLPROS aprobó tu marca. Abre la app para ver tu link.', 'pleased');
    elsif new.status = 'rejected' then
      perform public.rolpi_push(array[new.owner], 'Rolpi: OLPROS pide ajustes', 'Revisa la nota y corrige tu perfil para publicarlo.', 'explaining');
    elsif new.status = 'pending' and old.status = 'rejected' then
      perform public.rolpi_push(admins, 'Rolpi: marca corregida', new.name || ' ya corrigió su perfil.', 'alert');
    end if;
  end if;
  return null;
end;
$$;
drop trigger if exists push_specialist on public.specialists;
create trigger push_specialist after insert or update on public.specialists for each row execute function public.trg_push_specialist();

-- ───────────────────────── Recordatorios: Rolpi se preocupa conforme pasa el tiempo ─────────────────────────
-- Mismos tiempos y caras que la pantalla de inicio (src/lib/mood.js).
create or replace function public.rolpi_recordatorios()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  u record; is_adm boolean; own uuid[];
  n_leads int; n_brands int; oldest timestamptz; h numeric; d int; mood text; title text; body text; partes text; sent int := 0;
begin
  -- Solo de 9 a 20 h, hora de la Ciudad de México.
  if extract(hour from now() at time zone 'America/Mexico_City') not between 9 and 19 then return 0; end if;

  for u in select distinct user_id from public.push_subs loop
    -- máximo un recordatorio cada 11 horas por persona
    if exists (select 1 from public.push_log where user_id = u.user_id and sent_at > now() - interval '11 hours') then continue; end if;

    is_adm := exists (select 1 from public.admins where user_id = u.user_id);
    select coalesce(array_agg(id), '{}') into own from public.specialists where owner = u.user_id;

    select count(*) into n_leads from public.leads
      where status = 'new' and (is_adm or referrer_id = any (own) or wants_id = any (own));
    n_brands := 0;
    if is_adm then select count(*) into n_brands from public.specialists where status = 'pending'; end if;
    select min(t) into oldest from (
      select min(created_at) t from public.leads where status = 'new' and (is_adm or referrer_id = any (own) or wants_id = any (own))
      union all
      select min(created_at) from public.specialists where is_adm and status = 'pending'
    ) x;
    if n_leads + n_brands = 0 or oldest is null then continue; end if;

    h := extract(epoch from now() - oldest) / 3600;
    if h < 2 then continue; end if; -- si es reciente, ya le avisó el aviso inmediato
    d := greatest(1, round(h / 24));

    if is_adm then
      partes := concat_ws(' y ',
        case when n_brands > 0 then n_brands || case when n_brands = 1 then ' marca' else ' marcas' end || ' por revisar' end,
        case when n_leads > 0 then n_leads || case when n_leads = 1 then ' cliente' else ' clientes' end || ' sin contactar' end);
    else
      partes := n_leads || case when n_leads = 1 then ' cliente' else ' clientes' end;
    end if;

    if h < 12 then
      mood := 'explaining'; title := 'Rolpi: tienes pendientes';
      body := case when is_adm then 'Tienes pendiente: ' || partes || '.' else 'Tienes ' || partes || ' esperando respuesta. Entre más rápido contestes, más fácil es que cierren contigo.' end;
    elsif h < 36 then
      mood := 'thinking'; title := 'Rolpi sigue esperando';
      body := case when is_adm then 'Sigue pendiente: ' || partes || '.' else partes || case when n_leads = 1 then ' sigue' else ' siguen' end || ' sin respuesta. Ya pasó más de medio día.' end;
    elsif h < 96 then
      mood := 'worried'; title := 'Rolpi está preocupado';
      body := 'Van ' || d || ' días con ' || partes || (case when is_adm then '. Están esperando.' else ' sin respuesta. Se pueden enfriar.' end);
    else
      mood := 'sad'; title := 'Rolpi está triste';
      body := 'Llevan ' || d || ' días esperando: ' || partes || (case when is_adm then '.' else '. Si ya los contactaste, márcalos como Contactado.' end);
    end if;

    perform public.rolpi_push(array[u.user_id], title, body, mood);
    sent := sent + 1;
  end loop;
  return sent;
end;
$$;

-- Corre cada hora en punto. Requiere la extensión pg_cron (Supabase: Database → Extensions → pg_cron).
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('rolpi-recordatorios', '0 * * * *', 'select public.rolpi_recordatorios()');
exception when others then
  raise notice 'No pude programar los recordatorios: activa pg_cron en Database → Extensions y vuelve a correr este archivo.';
end;
$$;
