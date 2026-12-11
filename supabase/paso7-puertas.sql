-- Paso 7: "puertas" (hasta 3 servicios claros por marca) y pie de foto en el portafolio.
-- Córrelo una vez en Supabase > SQL Editor. Es seguro correrlo de nuevo.
alter table public.specialists
  add column if not exists doors jsonb not null default '[]'::jsonb,
  add column if not exists portfolio_notes text[] not null default '{}';

alter table public.specialists drop constraint if exists specialists_doors_check;
alter table public.specialists add constraint specialists_doors_check
  check (jsonb_typeof(doors) = 'array' and jsonb_array_length(doors) <= 3 and octet_length(doors::text) < 4000);
