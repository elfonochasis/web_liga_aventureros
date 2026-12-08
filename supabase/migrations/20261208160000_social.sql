-- Capa social: muro de actividad, likes, comentarios y seguimiento de compañías.

create table if not exists public.activity_events (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  entity_type text not null,
  entity_id uuid not null,
  actor_id uuid references public.profiles(id) on delete set null,
  title text not null,
  summary text,
  url_path text not null,
  created_at timestamptz not null default now()
);

create index if not exists activity_events_created_idx on public.activity_events (created_at desc);
create index if not exists activity_events_kind_idx on public.activity_events (kind);
create index if not exists activity_events_entity_idx on public.activity_events (entity_type, entity_id);

create table if not exists public.social_likes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null,
  target_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, target_type, target_id)
);

create index if not exists social_likes_target_idx on public.social_likes (target_type, target_id);

create table if not exists public.social_comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null,
  target_id uuid not null,
  body text not null check (char_length(body) between 1 and 500),
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists social_comments_target_idx
  on public.social_comments (target_type, target_id, created_at);

create table if not exists public.group_follows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  group_id uuid not null references public.groups(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, group_id)
);

create index if not exists group_follows_group_idx on public.group_follows (group_id);

alter table public.activity_events enable row level security;
alter table public.social_likes enable row level security;
alter table public.social_comments enable row level security;
alter table public.group_follows enable row level security;

-- Lectura pública de eventos
create policy activity_events_select on public.activity_events
  for select using (true);

create policy activity_events_insert_auth on public.activity_events
  for insert to authenticated
  with check (true);

create policy activity_events_admin on public.activity_events
  for all using (public.is_admin())
  with check (public.is_admin());

-- Likes
create policy social_likes_select on public.social_likes
  for select using (true);

create policy social_likes_insert on public.social_likes
  for insert to authenticated
  with check (auth.uid() = user_id);

create policy social_likes_delete on public.social_likes
  for delete to authenticated
  using (auth.uid() = user_id or public.is_admin());

-- Comentarios
create policy social_comments_select on public.social_comments
  for select using (deleted_at is null or public.is_admin());

create policy social_comments_insert on public.social_comments
  for insert to authenticated
  with check (auth.uid() = user_id);

create policy social_comments_update on public.social_comments
  for update to authenticated
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

-- Follows
create policy group_follows_select on public.group_follows
  for select using (true);

create policy group_follows_insert on public.group_follows
  for insert to authenticated
  with check (auth.uid() = user_id);

create policy group_follows_delete on public.group_follows
  for delete to authenticated
  using (auth.uid() = user_id or public.is_admin());
