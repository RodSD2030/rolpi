-- Rolpi · paso 4: protección contra spam en el formulario del cliente.
-- Cómo usarlo: en Supabase abre "SQL Editor", pega todo este archivo y presiona "Run".
-- Se puede correr más de una vez sin romper nada.
-- Límites: 3 solicitudes por teléfono cada hora y 120 en total cada hora.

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
  v_digits text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
begin
  if char_length(trim(coalesce(p_name, ''))) < 2 or char_length(v_digits) < 8 then
    raise exception 'Faltan tu nombre o tu teléfono.';
  end if;
  if p_message ~* '(https?://|www\.)' and char_length(p_message) < 40 then
    raise exception 'Escribe un mensaje más claro.';
  end if;

  if (select count(*) from public.leads where regexp_replace(phone, '\D', '', 'g') = v_digits and created_at > now() - interval '1 hour') >= 3
     or (select count(*) from public.leads where created_at > now() - interval '1 hour') >= 120 then
    raise exception 'too many requests';
  end if;

  select id into v_ref from public.specialists where slug = p_slug and status = 'approved';
  select id into v_wants from public.specialists where id = p_wants and status = 'approved';
  insert into public.leads (referrer_id, wants_id, name, phone, email, message, answers, areas)
  values (v_ref, v_wants, left(trim(p_name), 80), left(trim(p_phone), 30), nullif(left(trim(coalesce(p_email, '')), 120), ''),
          left(coalesce(p_message, ''), 600), coalesce(p_answers, '{}'::jsonb), coalesce(p_areas, '{}'))
  returning id into v_id;
  return v_id;
end;
$$;

grant execute on function public.submit_lead(text, uuid, text, text, text, text, jsonb, text[]) to anon, authenticated;
