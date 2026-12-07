-- =====================================================================
-- Solicitudes de rango Director de Juego (aprobadas por el Gran Maestre).
-- =====================================================================

create table public.director_requests (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles (id) on delete cascade,
  motivation     text,
  status         text not null default 'pendiente'
                   check (status in ('pendiente', 'aprobada', 'rechazada')),
  created_at     timestamptz not null default now(),
  decided_at     timestamptz,
  decided_by     uuid references public.profiles (id) on delete set null,
  decision_note  text
);

comment on table public.director_requests is
  'Cola de solicitudes de rango Director; solo el admin decide.';

-- Como máximo una solicitud pendiente por usuario
create unique index director_requests_one_pending_per_user
  on public.director_requests (user_id)
  where status = 'pendiente';

create index director_requests_status_idx on public.director_requests (status, created_at desc);

alter table public.director_requests enable row level security;

create policy "ver mis solicitudes o admin"
  on public.director_requests for select
  using (user_id = auth.uid() or public.is_admin());

create policy "jugador solicita director"
  on public.director_requests for insert
  with check (
    user_id = auth.uid()
    and public.current_app_role() = 'jugador'
    and status = 'pendiente'
  );

create policy "admin decide solicitudes"
  on public.director_requests for update
  using (public.is_admin())
  with check (public.is_admin());

grant select, insert, update on public.director_requests to authenticated;
