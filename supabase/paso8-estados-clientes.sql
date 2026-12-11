-- Paso 8: estados de cliente Nuevo, Contactado, Ganado y Perdido.
-- Córrelo una vez en Supabase > SQL Editor. Es seguro correrlo de nuevo.
alter table public.leads drop constraint if exists leads_status_check;
alter table public.leads add constraint leads_status_check
  check (status in ('new', 'contacted', 'won', 'lost', 'closed'));
