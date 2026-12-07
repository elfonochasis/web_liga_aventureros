-- =====================================================================
-- Aventuras enriquecidas, despacho a compañías, región geográfica,
-- bucket Storage para PDF de aventuras.
-- =====================================================================

-- Región de las compañías (liga nacional presencial)
alter table public.groups
  add column if not exists region text,
  add column if not exists province text,
  add column if not exists city text;

comment on column public.groups.region is 'Comunidad / zona amplia (p. ej. Castilla y León)';
comment on column public.groups.province is 'Provincia';
comment on column public.groups.city is 'Localidad o ciudad de la mesa';

-- Aventuras: briefing, PDF, estado editorial
alter table public.adventures
  add column if not exists briefing text,
  add column if not exists pdf_path text,
  add column if not exists pdf_url text,
  add column if not exists status text not null default 'publicada'
    check (status in ('borrador', 'publicada', 'archivada'));

comment on column public.adventures.briefing is 'Instrucciones de mesa para el Director (tras despacho)';
comment on column public.adventures.pdf_path is 'Ruta en bucket adventure-pdfs (league_id/adventure_id.pdf)';
comment on column public.adventures.pdf_url is 'URL externa opcional al PDF';

-- Despacho de misiones a compañías inscritas
create table if not exists public.adventure_assignments (
  id            uuid primary key default gen_random_uuid(),
  adventure_id  uuid not null references public.adventures (id) on delete cascade,
  group_id      uuid not null references public.groups (id) on delete cascade,
  league_id     uuid not null references public.leagues (id) on delete cascade,
  status        text not null default 'enviada'
                  check (status in ('enviada', 'aceptada', 'jugada', 'reportada')),
  assigned_at   timestamptz not null default now(),
  assigned_by   uuid references public.profiles (id) on delete set null,
  notes         text,
  unique (adventure_id, group_id)
);

create index if not exists adventure_assignments_group_idx
  on public.adventure_assignments (group_id, status);
create index if not exists adventure_assignments_league_idx
  on public.adventure_assignments (league_id, status);

alter table public.adventure_assignments enable row level security;

create policy "assignments visibles"
  on public.adventure_assignments for select
  using (
    public.is_admin()
    or public.is_director_of(group_id)
    or exists (
      select 1 from public.group_members gm
      where gm.group_id = adventure_assignments.group_id and gm.player_id = auth.uid()
    )
  );

create policy "admin gestiona assignments"
  on public.adventure_assignments for all
  using (public.is_admin()) with check (public.is_admin());

create policy "director actualiza estado assignment"
  on public.adventure_assignments for update
  using (public.is_director_of(group_id))
  with check (public.is_director_of(group_id));

grant select, insert, update, delete on public.adventure_assignments to authenticated;

-- Storage: PDF privados de aventuras
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'adventure-pdfs',
  'adventure-pdfs',
  false,
  20971520,
  array['application/pdf']
)
on conflict (id) do nothing;

create policy "admin sube pdf aventuras"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'adventure-pdfs' and public.is_admin());

create policy "admin actualiza pdf aventuras"
  on storage.objects for update to authenticated
  using (bucket_id = 'adventure-pdfs' and public.is_admin())
  with check (bucket_id = 'adventure-pdfs' and public.is_admin());

create policy "admin borra pdf aventuras"
  on storage.objects for delete to authenticated
  using (bucket_id = 'adventure-pdfs' and public.is_admin());

create policy "lectura pdf aventuras autorizada"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'adventure-pdfs'
    and (
      public.is_admin()
      or exists (
        select 1
          from public.adventures a
          join public.adventure_assignments aa on aa.adventure_id = a.id
         where a.pdf_path = name
           and public.is_director_of(aa.group_id)
      )
    )
  );
