-- Rolpi · paso 6b: botón "Mandarme un aviso de prueba". Requiere haber corrido el paso 6.
-- Se puede correr más de una vez sin romper nada.
create or replace function public.send_test_push()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare n integer;
begin
  if auth.uid() is null then raise exception 'No autorizado'; end if;
  select count(*) into n from public.push_subs where user_id = auth.uid();
  if n = 0 then return 0; end if;
  perform public.rolpi_push(array[auth.uid()], 'Rolpi: aviso de prueba', 'Si ves esto, los avisos funcionan en este aparato.', 'pleased');
  return n;
end;
$$;
grant execute on function public.send_test_push() to authenticated;
