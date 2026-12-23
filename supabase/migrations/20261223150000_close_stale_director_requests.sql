-- Si el rango se otorgó a mano, la solicitud podía seguir pendiente.
update public.director_requests dr
   set status = 'aprobada',
       decided_at = coalesce(dr.decided_at, now()),
       decision_note = coalesce(dr.decision_note, 'Cerrada: el perfil ya tenía rango de Director.')
  from public.profiles p
 where p.id = dr.user_id
   and dr.status = 'pendiente'
   and p.role in ('director', 'admin');
