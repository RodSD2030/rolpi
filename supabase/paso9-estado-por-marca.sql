-- Paso 9: cada marca lleva su propio estado de cada cliente.
-- Antes, quien compartió el link y quien recibe al cliente compartían UN solo estado,
-- y si uno marcaba "Ganado" o "Perdido", el otro lo veía igual. Ahora cada quien tiene el suyo.
-- Córrelo una vez en Supabase > SQL Editor. Es seguro correrlo de nuevo.

alter table public.leads add column if not exists referrer_status text not null default 'new';
alter table public.leads drop constraint if exists leads_referrer_status_check;
alter table public.leads add constraint leads_referrer_status_check
  check (referrer_status in ('new', 'contacted', 'won', 'lost', 'closed'));

-- Ya no se actualiza la tabla directamente: solo con esta función, que decide qué estado le toca a quien llama.
drop policy if exists "leads: actualizan admin, quien compartió y quien recibe" on public.leads;
revoke update on public.leads from authenticated;

create or replace function public.set_lead_status(p_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  l public.leads;
  o_w boolean; o_r boolean; done boolean := false;
begin
  if p_status not in ('new', 'contacted', 'won', 'lost') then raise exception 'Estado no válido'; end if;
  select * into l from public.leads where id = p_id;
  if not found then raise exception 'No encontré ese cliente'; end if;
  o_w := public.owns_specialist(l.wants_id);
  o_r := public.owns_specialist(l.referrer_id);
  if o_w then update public.leads set status = p_status where id = p_id; done := true; end if;
  if o_r then update public.leads set referrer_status = p_status where id = p_id; done := true; end if;
  if not done and public.is_admin() then update public.leads set status = p_status where id = p_id; done := true; end if;
  if not done then raise exception 'No tienes permiso para cambiar este cliente'; end if;
end;
$$;
grant execute on function public.set_lead_status(uuid, text) to authenticated;

-- Los recordatorios cuentan los pendientes según el estado de cada quien.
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
      where (is_adm or referrer_id = any (own) or wants_id = any (own)) and (case when wants_id = any (own) then status when referrer_id = any (own) then referrer_status else status end) = 'new';
    n_brands := 0;
    if is_adm then select count(*) into n_brands from public.specialists where status = 'pending'; end if;
    select min(t) into oldest from (
      select min(created_at) t from public.leads where (is_adm or referrer_id = any (own) or wants_id = any (own)) and (case when wants_id = any (own) then status when referrer_id = any (own) then referrer_status else status end) = 'new'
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
