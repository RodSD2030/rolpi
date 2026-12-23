-- Paso 10: WhatsApp de cada marca, en una tabla PRIVADA.
-- La tabla de marcas es pública (la lee el diagnóstico de los clientes), por eso el WhatsApp no va ahí:
-- solo lo ven la propia marca y OLPROS. Córrelo una vez en Supabase > SQL Editor. Es seguro correrlo de nuevo.
create table if not exists public.specialist_private (
  specialist_id uuid primary key references public.specialists(id) on delete cascade,
  whatsapp text not null default '' check (length(whatsapp) <= 15 and whatsapp ~ '^[0-9]*$')
);
alter table public.specialist_private enable row level security;

drop policy if exists "privado: ven marca y admin" on public.specialist_private;
create policy "privado: ven marca y admin" on public.specialist_private
  for select to authenticated using (public.is_admin() or public.owns_specialist(specialist_id));

drop policy if exists "privado: crea la marca" on public.specialist_private;
create policy "privado: crea la marca" on public.specialist_private
  for insert to authenticated with check (public.owns_specialist(specialist_id));

drop policy if exists "privado: edita la marca" on public.specialist_private;
create policy "privado: edita la marca" on public.specialist_private
  for update to authenticated using (public.owns_specialist(specialist_id)) with check (public.owns_specialist(specialist_id));

grant select, insert, update on public.specialist_private to authenticated;
