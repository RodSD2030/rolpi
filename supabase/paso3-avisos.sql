-- Rolpi · paso 3: avisos por correo.
-- Antes de correrlo, cambia PON_AQUI_EL_SECRETO por la misma frase que pongas en Netlify como NOTIFY_SECRET.
-- Se puede correr más de una vez sin romper nada. Si un aviso falla, el registro o la solicitud se guardan igual.

create extension if not exists pg_net with schema extensions;

create or replace function public.rolpi_aviso(payload jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform net.http_post(
    url := 'https://rolpi.netlify.app/.netlify/functions/avisos',
    body := payload,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-secret', 'PON_AQUI_EL_SECRETO')
  );
exception when others then
  null; -- un aviso que falla nunca debe impedir que se guarde algo
end;
$$;

-- Marcas: nueva, corrigió su perfil, aprobada o con cambios pedidos.
create or replace function public.trg_aviso_specialist()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    perform public.rolpi_aviso(jsonb_build_object('event', 'brand_new', 'name', new.name, 'specialty', new.specialty));
  elsif new.status is distinct from old.status then
    if new.status = 'approved' then
      perform public.rolpi_aviso(jsonb_build_object('event', 'brand_approved', 'name', new.name, 'slug', new.slug, 'email', new.contact_email));
    elsif new.status = 'rejected' then
      perform public.rolpi_aviso(jsonb_build_object('event', 'brand_changes', 'name', new.name, 'note', new.review_note, 'email', new.contact_email));
    elsif new.status = 'pending' and old.status = 'rejected' then
      perform public.rolpi_aviso(jsonb_build_object('event', 'brand_resubmitted', 'name', new.name, 'specialty', new.specialty));
    end if;
  end if;
  return null;
end;
$$;

drop trigger if exists aviso_specialist on public.specialists;
create trigger aviso_specialist after insert or update on public.specialists
  for each row execute function public.trg_aviso_specialist();

-- Clientes: avisa a OLPROS, a la marca que compartió el link y al especialista con quien quiere hablar.
create or replace function public.trg_aviso_lead()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  w public.specialists;
  r public.specialists;
begin
  select * into w from public.specialists where id = new.wants_id;
  select * into r from public.specialists where id = new.referrer_id;
  perform public.rolpi_aviso(jsonb_build_object(
    'event', 'lead_new',
    'lead', jsonb_build_object('name', new.name, 'phone', new.phone, 'email', new.email, 'message', new.message),
    'wants', jsonb_build_object('name', w.name, 'email', w.contact_email),
    'referrer', jsonb_build_object('name', r.name, 'email', r.contact_email)
  ));
  return null;
end;
$$;

drop trigger if exists aviso_lead on public.leads;
create trigger aviso_lead after insert on public.leads
  for each row execute function public.trg_aviso_lead();
