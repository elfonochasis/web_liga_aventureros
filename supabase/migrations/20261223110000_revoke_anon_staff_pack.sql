-- El pack de staff (briefing + PDF) solo lo usan admin/director autenticados.
revoke all on function public.adventure_staff_pack(uuid) from public;
revoke all on function public.adventure_staff_pack(uuid) from anon;
grant execute on function public.adventure_staff_pack(uuid) to authenticated, service_role;
