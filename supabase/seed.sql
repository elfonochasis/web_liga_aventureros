-- =====================================================================
--  Seed demo rico (idempotente por UUIDs/slugs fijos).
--  Ejecutar DESPUÉS de las migraciones 20261207* y 20261208*
--  (ficha/inventario, social, rule_*). Si falta 20261208140000, el bloque
--  de fichas aplica ADD COLUMN IF NOT EXISTS como red de seguridad.
--
--  Credenciales (password para todos: DemoLiga2027!)
--    demo-admin@liga.local   → admin (Gran Maestre)
--    demo-dir1@liga.local    → director (Los Cuervos de Robleda)
--    demo-dir2@liga.local    → director (Espadas del Ebro)
--    demo-dir3@liga.local    → director (Hijos del Puerto)
--    demo-j1@liga.local … demo-j6@liga.local → jugadores
--
--  Re-ejecutar limpia y recrea solo estos datos demo.
-- =====================================================================

create extension if not exists pgcrypto;

-- UUIDs fijos documentados
-- users
-- a1111111-1111-4111-8111-111111111101 admin
-- a1111111-1111-4111-8111-111111111102 dir1
-- a1111111-1111-4111-8111-111111111103 dir2
-- a1111111-1111-4111-8111-111111111104 dir3
-- a1111111-1111-4111-8111-111111111111..116 jugadores
-- groups
-- b2222222-2222-4222-8222-222222222201 Cuervos
-- b2222222-2222-4222-8222-222222222202 Espadas
-- b2222222-2222-4222-8222-222222222203 Hijos
-- leagues
-- c3333333-3333-4333-8333-333333333301 otoño 2025
-- c3333333-3333-4333-8333-333333333302 invierno 2027

begin;

-- ---------------------------------------------------------------------
-- 1) Limpieza de datos demo previos (orden FK)
-- ---------------------------------------------------------------------
delete from public.adventure_assignments
 where group_id in (
   'b2222222-2222-4222-8222-222222222201',
   'b2222222-2222-4222-8222-222222222202',
   'b2222222-2222-4222-8222-222222222203'
 )
 or league_id in (
   'c3333333-3333-4333-8333-333333333301',
   'c3333333-3333-4333-8333-333333333302'
 );

delete from public.report_results
 where report_id in (
   select id from public.mission_reports
    where league_id in (
      'c3333333-3333-4333-8333-333333333301',
      'c3333333-3333-4333-8333-333333333302'
    )
    or group_id in (
      'b2222222-2222-4222-8222-222222222201',
      'b2222222-2222-4222-8222-222222222202',
      'b2222222-2222-4222-8222-222222222203'
    )
 );

update public.heroes set killed_in_report = null
 where owner_id in (
   'a1111111-1111-4111-8111-111111111101',
   'a1111111-1111-4111-8111-111111111102',
   'a1111111-1111-4111-8111-111111111103',
   'a1111111-1111-4111-8111-111111111104',
   'a1111111-1111-4111-8111-111111111111',
   'a1111111-1111-4111-8111-111111111112',
   'a1111111-1111-4111-8111-111111111113',
   'a1111111-1111-4111-8111-111111111114',
   'a1111111-1111-4111-8111-111111111115',
   'a1111111-1111-4111-8111-111111111116'
 );

delete from public.mission_reports
 where league_id in (
   'c3333333-3333-4333-8333-333333333301',
   'c3333333-3333-4333-8333-333333333302'
 )
 or group_id in (
   'b2222222-2222-4222-8222-222222222201',
   'b2222222-2222-4222-8222-222222222202',
   'b2222222-2222-4222-8222-222222222203'
 );

delete from public.heroes
 where owner_id in (
   'a1111111-1111-4111-8111-111111111101',
   'a1111111-1111-4111-8111-111111111102',
   'a1111111-1111-4111-8111-111111111103',
   'a1111111-1111-4111-8111-111111111104',
   'a1111111-1111-4111-8111-111111111111',
   'a1111111-1111-4111-8111-111111111112',
   'a1111111-1111-4111-8111-111111111113',
   'a1111111-1111-4111-8111-111111111114',
   'a1111111-1111-4111-8111-111111111115',
   'a1111111-1111-4111-8111-111111111116'
 )
 or group_id in (
   'b2222222-2222-4222-8222-222222222201',
   'b2222222-2222-4222-8222-222222222202',
   'b2222222-2222-4222-8222-222222222203'
 );

delete from public.league_entries
 where league_id in (
   'c3333333-3333-4333-8333-333333333301',
   'c3333333-3333-4333-8333-333333333302'
 )
 or group_id in (
   'b2222222-2222-4222-8222-222222222201',
   'b2222222-2222-4222-8222-222222222202',
   'b2222222-2222-4222-8222-222222222203'
 );

delete from public.group_members
 where group_id in (
   'b2222222-2222-4222-8222-222222222201',
   'b2222222-2222-4222-8222-222222222202',
   'b2222222-2222-4222-8222-222222222203'
 );

delete from public.group_invites
 where group_id in (
   'b2222222-2222-4222-8222-222222222201',
   'b2222222-2222-4222-8222-222222222202',
   'b2222222-2222-4222-8222-222222222203'
 );

delete from public.director_requests
 where user_id in (
   'a1111111-1111-4111-8111-111111111111',
   'a1111111-1111-4111-8111-111111111112',
   'a1111111-1111-4111-8111-111111111113',
   'a1111111-1111-4111-8111-111111111114',
   'a1111111-1111-4111-8111-111111111115',
   'a1111111-1111-4111-8111-111111111116'
 );

delete from public.chronicles
 where slug in (
   'se-abren-las-puertas-de-la-liga',
   'cierra-el-otono-de-la-marca',
   'el-invierno-vuelve-a-llamar'
 );

delete from public.adventures
 where league_id in (
   'c3333333-3333-4333-8333-333333333301',
   'c3333333-3333-4333-8333-333333333302'
 );

delete from public.leagues
 where id in (
   'c3333333-3333-4333-8333-333333333301',
   'c3333333-3333-4333-8333-333333333302'
 )
 or slug in ('liga-otono-2025', 'liga-de-invierno-2027');

delete from public.groups
 where id in (
   'b2222222-2222-4222-8222-222222222201',
   'b2222222-2222-4222-8222-222222222202',
   'b2222222-2222-4222-8222-222222222203'
 )
 or name in (
   'Los Cuervos de Robleda',
   'Espadas del Ebro',
   'Hijos del Puerto'
 );

-- ---------------------------------------------------------------------
-- 2) Usuarios auth + identities (password: DemoLiga2027!)
-- ---------------------------------------------------------------------
with demo_users(id, email, display_name) as (
  values
    ('a1111111-1111-4111-8111-111111111101'::uuid, 'demo-admin@liga.local', 'Gran Maestre Demo'),
    ('a1111111-1111-4111-8111-111111111102'::uuid, 'demo-dir1@liga.local',  'Dir. Aldara Cuervo'),
    ('a1111111-1111-4111-8111-111111111103'::uuid, 'demo-dir2@liga.local',  'Dir. Bernat del Ebro'),
    ('a1111111-1111-4111-8111-111111111104'::uuid, 'demo-dir3@liga.local',  'Dir. Cáliz Marina'),
    ('a1111111-1111-4111-8111-111111111111'::uuid, 'demo-j1@liga.local',    'Jugador Torán'),
    ('a1111111-1111-4111-8111-111111111112'::uuid, 'demo-j2@liga.local',    'Jugadora Mira'),
    ('a1111111-1111-4111-8111-111111111113'::uuid, 'demo-j3@liga.local',    'Jugador Kael'),
    ('a1111111-1111-4111-8111-111111111114'::uuid, 'demo-j4@liga.local',    'Jugadora Sira'),
    ('a1111111-1111-4111-8111-111111111115'::uuid, 'demo-j5@liga.local',    'Jugador Nol'),
    ('a1111111-1111-4111-8111-111111111116'::uuid, 'demo-j6@liga.local',    'Jugadora Enya')
)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000',
  d.id,
  'authenticated',
  'authenticated',
  d.email,
  crypt('DemoLiga2027!', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('display_name', d.display_name),
  now(),
  now(),
  '',
  '',
  '',
  ''
from demo_users d
on conflict (id) do update set
  email = excluded.email,
  encrypted_password = excluded.encrypted_password,
  email_confirmed_at = coalesce(auth.users.email_confirmed_at, now()),
  raw_user_meta_data = excluded.raw_user_meta_data,
  updated_at = now();

with demo_users(id, email) as (
  values
    ('a1111111-1111-4111-8111-111111111101'::uuid, 'demo-admin@liga.local'),
    ('a1111111-1111-4111-8111-111111111102'::uuid, 'demo-dir1@liga.local'),
    ('a1111111-1111-4111-8111-111111111103'::uuid, 'demo-dir2@liga.local'),
    ('a1111111-1111-4111-8111-111111111104'::uuid, 'demo-dir3@liga.local'),
    ('a1111111-1111-4111-8111-111111111111'::uuid, 'demo-j1@liga.local'),
    ('a1111111-1111-4111-8111-111111111112'::uuid, 'demo-j2@liga.local'),
    ('a1111111-1111-4111-8111-111111111113'::uuid, 'demo-j3@liga.local'),
    ('a1111111-1111-4111-8111-111111111114'::uuid, 'demo-j4@liga.local'),
    ('a1111111-1111-4111-8111-111111111115'::uuid, 'demo-j5@liga.local'),
    ('a1111111-1111-4111-8111-111111111116'::uuid, 'demo-j6@liga.local')
)
insert into auth.identities (
  id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
)
select
  d.id,
  d.id,
  jsonb_build_object('sub', d.id::text, 'email', d.email),
  'email',
  d.id::text,
  now(),
  now(),
  now()
from demo_users d
on conflict (provider, provider_id) do update set
  identity_data = excluded.identity_data,
  updated_at = now();

-- Perfiles (trigger puede haberlos creado; forzamos roles/bios)
insert into public.profiles (id, display_name, role, bio)
values
  ('a1111111-1111-4111-8111-111111111101', 'Gran Maestre Demo', 'admin', 'Custodia el edicto de la Liga.'),
  ('a1111111-1111-4111-8111-111111111102', 'Dir. Aldara Cuervo', 'director', 'Dirige Los Cuervos de Robleda.'),
  ('a1111111-1111-4111-8111-111111111103', 'Dir. Bernat del Ebro', 'director', 'Dirige Espadas del Ebro.'),
  ('a1111111-1111-4111-8111-111111111104', 'Dir. Cáliz Marina', 'director', 'Dirige Hijos del Puerto.'),
  ('a1111111-1111-4111-8111-111111111111', 'Jugador Torán', 'jugador', null),
  ('a1111111-1111-4111-8111-111111111112', 'Jugadora Mira', 'jugador', null),
  ('a1111111-1111-4111-8111-111111111113', 'Jugador Kael', 'jugador', null),
  ('a1111111-1111-4111-8111-111111111114', 'Jugadora Sira', 'jugador', null),
  ('a1111111-1111-4111-8111-111111111115', 'Jugador Nol', 'jugador', null),
  ('a1111111-1111-4111-8111-111111111116', 'Jugadora Enya', 'jugador', null)
on conflict (id) do update set
  display_name = excluded.display_name,
  role = excluded.role,
  bio = excluded.bio;

-- ---------------------------------------------------------------------
-- 3) Ligas: pasada + actual
-- ---------------------------------------------------------------------
insert into public.leagues (
  id, slug, name, tagline, description, game_system, rules, hero_creation_guidelines,
  periodicity, prizes, max_level, starts_on, ends_on, status, created_by
) values
(
  'c3333333-3333-4333-8333-333333333301',
  'liga-otono-2025',
  'Liga de Otoño de la Marca',
  'Las hojas caen y las espadas se alzan.',
  'La liga que cerró el ciclo 2025. Sus gestas alimentan el Salón de la Fama y el Cementerio.',
  'aventuras',
  E'## Reglas\n- Informes en 7 días.\n- Solo cuentan validados.\n\n## Puntuación\n- 1 pt/enemigo, 0.01 oro, 0.01 PX, 10 por misión, -25 por caído.',
  E'- Nivel 1 inicial, Caja Roja.\n- Un héroe activo por jugador y compañía.',
  'Una misión cada dos semanas',
  E'1º: pantalla del Director.\n2º: dados de la Liga.\nMención: héroe caído más épico.',
  10, '2025-09-01', '2025-12-15', 'finalizada',
  'a1111111-1111-4111-8111-111111111101'
),
(
  'c3333333-3333-4333-8333-333333333302',
  'liga-de-invierno-2027',
  'Liga de Invierno de la Marca',
  'Cuando la nieve cubre Robleda, solo los valientes salen de la taberna.',
  'La liga actual. Inscripciones abiertas; primeras misiones ya despachadas.',
  'cronicas',
  E'## Reglas generales\n- Cada grupo debe estar dirigido por un Director inscrito.\n- Misiones en el orden publicado.\n- Informe en máximo 7 días.\n\n## Puntuación\n- 1 punto por enemigo.\n- 1 punto por cada 100 mo.\n- 1 punto por cada 100 PX.\n- 10 puntos por misión.\n- -25 por héroe caído.',
  E'- Nivel inicial 1, 4d6 descartando el menor.\n- Razas y clases de la Caja Roja.\n- Un héroe activo por grupo.',
  'Una misión cada dos semanas',
  E'1º: lote de manuales firmado.\n2º: pantalla del Director.\n3º: set de dados.\nMención: héroe caído más épico en la crónica.',
  10, '2027-01-08', '2027-04-30', 'inscripcion',
  'a1111111-1111-4111-8111-111111111101'
);

-- Aventuras liga pasada
insert into public.adventures (
  id, league_id, title, summary, briefing, difficulty, recommended_level,
  available_from, available_until, order_index, status
) values
(
  'd4444444-4444-4444-8444-444444444401',
  'c3333333-3333-4333-8333-333333333301',
  'Cosecha de Huesos',
  'Los campos de Marvalar dan una cosecha que no debería crecer.',
  'Encuentro inicial con aldeanos; undead ligeros; jefe: espantapájaros animado.',
  1, '1-2', '2025-09-05', '2025-09-25', 1, 'archivada'
),
(
  'd4444444-4444-4444-8444-444444444402',
  'c3333333-3333-4333-8333-333333333301',
  'El Puente de las Tres Mentiras',
  'Un peaje imposible exige verdades que nadie quiere decir.',
  'Trampa social + emboscada de bandidos; puente inestable.',
  2, '2-3', '2025-09-26', '2025-10-16', 2, 'archivada'
),
(
  'd4444444-4444-4444-8444-444444444403',
  'c3333333-3333-4333-8333-333333333301',
  'Campamento del Cuervo Rojo',
  'Mercenarios renegados amenazan las rutas del norte.',
  'Asalto nocturno o infiltración; jefe: capitán renegado Nv4.',
  3, '3-4', '2025-10-17', '2025-11-10', 3, 'archivada'
),
(
  'd4444444-4444-4444-8444-444444444404',
  'c3333333-3333-4333-8333-333333333301',
  'La Corona de Musgo',
  'En las ruinas del rey otoñal duerme un secreto que cierra la liga.',
  'Dungeon corto; puzzle de estaciones; combate final épico.',
  4, '4-5', '2025-11-11', '2025-12-10', 4, 'archivada'
);

-- Aventuras liga actual
insert into public.adventures (
  id, league_id, title, summary, briefing, difficulty, recommended_level,
  available_from, available_until, order_index, status, pdf_url
) values
(
  'd4444444-4444-4444-8444-444444444411',
  'c3333333-3333-4333-8333-333333333302',
  'El Lamento de la Torre Hundida',
  'Algo se agita bajo las aguas heladas del lago de Robleda.',
  'Mapa del lago; encuentros acuáticos; recompensa: amuleto hundido (sin magia).',
  1, '1-2', '2027-01-08', '2027-01-28', 1, 'publicada',
  'https://example.com/demo/torre-hundida.pdf'
),
(
  'd4444444-4444-4444-8444-444444444412',
  'c3333333-3333-4333-8333-333333333302',
  'La Cripta del Rey Sin Nombre',
  'Una tumba olvidada ha sido profanada. Los muertos caminan.',
  'Cripta de 6 salas; no usar fuego abierto cerca de los tapices.',
  2, '2-3', '2027-01-29', '2027-02-18', 2, 'publicada', null
),
(
  'd4444444-4444-4444-8444-444444444413',
  'c3333333-3333-4333-8333-333333333302',
  'Sombras sobre el Paso de Hierro',
  'Los orcos de la Montaña Negra bajan por el paso.',
  'Escolta de caravana; emboscadas; clima extremo.',
  3, '3-4', '2027-02-19', '2027-03-12', 3, 'publicada', null
),
(
  'd4444444-4444-4444-8444-444444444414',
  'c3333333-3333-4333-8333-333333333302',
  'El Corazón del Dragón Blanco',
  'La bestia que trajo el invierno duerme en su cubil.',
  'Final de liga; dragón joven; negociar o combatir.',
  5, '5+', '2027-03-13', '2027-04-20', 4, 'borrador', null
);

-- ---------------------------------------------------------------------
-- 4) Compañías + miembros + invites
-- ---------------------------------------------------------------------
insert into public.groups (
  id, name, motto, description, director_id, region, province, city
) values
(
  'b2222222-2222-4222-8222-222222222201',
  'Los Cuervos de Robleda',
  'Donde cae la sombra, picamos primero.',
  'Compañía veterana de la Marca interior. Ganadora clara de la Liga de Otoño.',
  'a1111111-1111-4111-8111-111111111102',
  'Castilla y León', 'León', 'Robleda'
),
(
  'b2222222-2222-4222-8222-222222222202',
  'Espadas del Ebro',
  'El río nos lleva; el acero nos guarda.',
  'Mesa aragonesa, fuerte en oro y gestas.',
  'a1111111-1111-4111-8111-111111111103',
  'Aragón', 'Zaragoza', 'Zaragoza'
),
(
  'b2222222-2222-4222-8222-222222222203',
  'Hijos del Puerto',
  'Sal y sangre, misma moneda.',
  'Compañía costera; muchos caídos, pocas canciones felices.',
  'a1111111-1111-4111-8111-111111111104',
  'Galicia', 'A Coruña', 'A Coruña'
);

-- El trigger create_group_invite ya insertó filas; fijamos códigos demo
update public.group_invites set code = 'CUERVOS1' where group_id = 'b2222222-2222-4222-8222-222222222201';
update public.group_invites set code = 'EBRO2025' where group_id = 'b2222222-2222-4222-8222-222222222202';
update public.group_invites set code = 'PUERTO7'  where group_id = 'b2222222-2222-4222-8222-222222222203';

insert into public.group_members (group_id, player_id) values
  ('b2222222-2222-4222-8222-222222222201', 'a1111111-1111-4111-8111-111111111102'),
  ('b2222222-2222-4222-8222-222222222201', 'a1111111-1111-4111-8111-111111111111'),
  ('b2222222-2222-4222-8222-222222222201', 'a1111111-1111-4111-8111-111111111112'),
  ('b2222222-2222-4222-8222-222222222202', 'a1111111-1111-4111-8111-111111111103'),
  ('b2222222-2222-4222-8222-222222222202', 'a1111111-1111-4111-8111-111111111113'),
  ('b2222222-2222-4222-8222-222222222202', 'a1111111-1111-4111-8111-111111111114'),
  ('b2222222-2222-4222-8222-222222222203', 'a1111111-1111-4111-8111-111111111104'),
  ('b2222222-2222-4222-8222-222222222203', 'a1111111-1111-4111-8111-111111111115'),
  ('b2222222-2222-4222-8222-222222222203', 'a1111111-1111-4111-8111-111111111116');

insert into public.league_entries (league_id, group_id, status, requested_at, decided_at) values
  ('c3333333-3333-4333-8333-333333333301', 'b2222222-2222-4222-8222-222222222201', 'aprobada', '2025-08-20', '2025-08-22'),
  ('c3333333-3333-4333-8333-333333333301', 'b2222222-2222-4222-8222-222222222202', 'aprobada', '2025-08-21', '2025-08-22'),
  ('c3333333-3333-4333-8333-333333333301', 'b2222222-2222-4222-8222-222222222203', 'aprobada', '2025-08-21', '2025-08-23'),
  ('c3333333-3333-4333-8333-333333333302', 'b2222222-2222-4222-8222-222222222201', 'aprobada', '2026-12-01', '2026-12-02'),
  ('c3333333-3333-4333-8333-333333333302', 'b2222222-2222-4222-8222-222222222202', 'aprobada', '2026-12-01', '2026-12-02'),
  ('c3333333-3333-4333-8333-333333333302', 'b2222222-2222-4222-8222-222222222203', 'aprobada', '2026-12-03', '2026-12-04');

-- ---------------------------------------------------------------------
-- 5) Héroes (activos, retirados, caídos)
-- ---------------------------------------------------------------------
-- Desactivar guardas de sistema para seed
select set_config('liga.system_update', 'on', true);

insert into public.heroes (
  id, owner_id, group_id, name, ancestry, class, level, alignment, backstory,
  status, validated, validated_by, validated_at, retired_at, died_at, death_cause, epitaph
) values
-- Cuervos (ganadores)
(
  'e5555555-5555-4555-8555-555555555501',
  'a1111111-1111-4111-8111-111111111111',
  'b2222222-2222-4222-8222-222222222201',
  'Torán el Cortés', 'Humano', 'Guerrero', 5, 'Legal Neutral',
  'Veterano de la Liga de Otoño; favorito del Salón de la Fama.',
  'activo', true, 'a1111111-1111-4111-8111-111111111102', '2025-09-01', null, null, null, null
),
(
  'e5555555-5555-4555-8555-555555555502',
  'a1111111-1111-4111-8111-111111111112',
  'b2222222-2222-4222-8222-222222222201',
  'Mira de la Niebla', 'Elfa', 'Maga', 4, 'Neutral',
  'Teje hechizos como quien teje redes.',
  'activo', true, 'a1111111-1111-4111-8111-111111111102', '2025-09-01', null, null, null, null
),
(
  'e5555555-5555-4555-8555-555555555503',
  'a1111111-1111-4111-8111-111111111102',
  'b2222222-2222-4222-8222-222222222201',
  'Cuervo Viejo', 'Humano', 'Clérigo', 3, 'Legal Bueno',
  'Retirado tras bendecir demasiadas tumbas.',
  'retirado', true, 'a1111111-1111-4111-8111-111111111102', '2025-09-01', '2025-12-20', null, null, null
),
-- Espadas
(
  'e5555555-5555-4555-8555-555555555511',
  'a1111111-1111-4111-8111-111111111113',
  'b2222222-2222-4222-8222-222222222202',
  'Kael Ríoabajo', 'Enano', 'Guerrero', 4, 'Legal Neutral',
  'Rompe escudos y cuenta monedas.',
  'activo', true, 'a1111111-1111-4111-8111-111111111103', '2025-09-02', null, null, null, null
),
(
  'e5555555-5555-4555-8555-555555555512',
  'a1111111-1111-4111-8111-111111111114',
  'b2222222-2222-4222-8222-222222222202',
  'Sira Candela', 'Humana', 'Pícara', 3, 'Caótica Neutral',
  'Sonríe cuando el botín brilla.',
  'activo', true, 'a1111111-1111-4111-8111-111111111103', '2025-09-02', null, null, null, null
),
(
  'e5555555-5555-4555-8555-555555555513',
  'a1111111-1111-4111-8111-111111111113',
  'b2222222-2222-4222-8222-222222222202',
  'Borgul el Corto', 'Enano', 'Clérigo', 2, 'Legal Bueno',
  'Cayó defendiendo el puente.',
  'caido', true, 'a1111111-1111-4111-8111-111111111103', '2025-09-02', null,
  '2025-10-05', 'Empalado por una mentira con forma de lanza',
  'Mintió una sola vez. Fue suficiente.'
),
-- Puerto (más caídos)
(
  'e5555555-5555-4555-8555-555555555521',
  'a1111111-1111-4111-8111-111111111115',
  'b2222222-2222-4222-8222-222222222203',
  'Nol Salmuera', 'Humano', 'Guerrero', 2, 'Neutral',
  'Nuevo estandarte tras demasiados funerales.',
  'activo', true, 'a1111111-1111-4111-8111-111111111104', '2025-09-03', null, null, null, null
),
(
  'e5555555-5555-4555-8555-555555555522',
  'a1111111-1111-4111-8111-111111111116',
  'b2222222-2222-4222-8222-222222222203',
  'Enya de la Bruma', 'Mediana', 'Maga', 2, 'Neutral Bueno',
  'Aprendiz que aún cuenta a los caídos cada noche.',
  'activo', false, null, null, null, null, null, null
),
(
  'e5555555-5555-4555-8555-555555555523',
  'a1111111-1111-4111-8111-111111111115',
  'b2222222-2222-4222-8222-222222222203',
  'Bran del Muellaje', 'Humano', 'Pícaro', 3, 'Caótico Neutral',
  'Robó una vez de más.',
  'caido', true, 'a1111111-1111-4111-8111-111111111104', '2025-09-03', null,
  '2025-09-20', 'Despeñado en la cosecha de huesos',
  'Quiso el oro. La tierra se lo quedó.'
),
(
  'e5555555-5555-4555-8555-555555555524',
  'a1111111-1111-4111-8111-111111111116',
  'b2222222-2222-4222-8222-222222222203',
  'Lira Tempestad', 'Elfa', 'Exploradora', 3, 'Neutral Bueno',
  'Última en la fila, primera en la tumba.',
  'caido', true, 'a1111111-1111-4111-8111-111111111104', '2025-09-03', null,
  '2025-11-02', 'Flecha orca en el Paso de Hierro (réplica otoñal)',
  'No huyó. Eso basta.'
),
(
  'e5555555-5555-4555-8555-555555555525',
  'a1111111-1111-4111-8111-111111111104',
  'b2222222-2222-4222-8222-222222222203',
  'Capitán Rueda', 'Humano', 'Guerrero', 4, 'Legal Neutral',
  'Colgó la espada al ver el puerto en calma.',
  'retirado', true, 'a1111111-1111-4111-8111-111111111104', '2025-09-03', '2025-12-01', null, null, null
);

-- ---------------------------------------------------------------------
-- 6) Informes validados (liga pasada) + 1 pendiente (liga actual)
-- ---------------------------------------------------------------------
insert into public.mission_reports (
  id, league_id, adventure_id, group_id, submitted_by, played_on, summary, status, validated_at
) values
-- Cuervos: 4 misiones (campeones)
(
  'f6666666-6666-4666-8666-666666666601',
  'c3333333-3333-4333-8333-333333333301',
  'd4444444-4444-4444-8444-444444444401',
  'b2222222-2222-4222-8222-222222222201',
  'a1111111-1111-4111-8111-111111111102',
  '2025-09-12',
  'Limpiaron los campos. Torán abrió camino; Mira quemó los restos.',
  'pendiente', null
),
(
  'f6666666-6666-4666-8666-666666666602',
  'c3333333-3333-4333-8333-333333333301',
  'd4444444-4444-4444-8444-444444444402',
  'b2222222-2222-4222-8222-222222222201',
  'a1111111-1111-4111-8111-111111111102',
  '2025-10-02',
  'Pagaron el peaje con media verdad. El puente aguantó.',
  'pendiente', null
),
(
  'f6666666-6666-4666-8666-666666666603',
  'c3333333-3333-4333-8333-333333333301',
  'd4444444-4444-4444-8444-444444444403',
  'b2222222-2222-4222-8222-222222222201',
  'a1111111-1111-4111-8111-111111111102',
  '2025-10-28',
  'Asalto limpio al campamento. Botín generoso.',
  'pendiente', null
),
(
  'f6666666-6666-4666-8666-666666666604',
  'c3333333-3333-4333-8333-333333333301',
  'd4444444-4444-4444-8444-444444444404',
  'b2222222-2222-4222-8222-222222222201',
  'a1111111-1111-4111-8111-111111111102',
  '2025-12-01',
  'Coronaron la temporada. Torán alzó la Corona de Musgo.',
  'pendiente', null
),
-- Espadas: 3 misiones + 1 muerte
(
  'f6666666-6666-4666-8666-666666666611',
  'c3333333-3333-4333-8333-333333333301',
  'd4444444-4444-4444-8444-444444444401',
  'b2222222-2222-4222-8222-222222222202',
  'a1111111-1111-4111-8111-111111111103',
  '2025-09-14',
  'Más oro que gloria. Kael contó cada moneda.',
  'pendiente', null
),
(
  'f6666666-6666-4666-8666-666666666612',
  'c3333333-3333-4333-8333-333333333301',
  'd4444444-4444-4444-8444-444444444402',
  'b2222222-2222-4222-8222-222222222202',
  'a1111111-1111-4111-8111-111111111103',
  '2025-10-05',
  'Borgul cayó en el puente. El resto siguió.',
  'pendiente', null
),
(
  'f6666666-6666-4666-8666-666666666613',
  'c3333333-3333-4333-8333-333333333301',
  'd4444444-4444-4444-8444-444444444403',
  'b2222222-2222-4222-8222-222222222202',
  'a1111111-1111-4111-8111-111111111103',
  '2025-11-01',
  'Venganza medida. El Cuervo Rojo no volvió a volar.',
  'pendiente', null
),
-- Puerto: 2 misiones con muertes
(
  'f6666666-6666-4666-8666-666666666621',
  'c3333333-3333-4333-8333-333333333301',
  'd4444444-4444-4444-8444-444444444401',
  'b2222222-2222-4222-8222-222222222203',
  'a1111111-1111-4111-8111-111111111104',
  '2025-09-20',
  'Bran cayó. El puerto guarda silencio.',
  'pendiente', null
),
(
  'f6666666-6666-4666-8666-666666666622',
  'c3333333-3333-4333-8333-333333333301',
  'd4444444-4444-4444-8444-444444444403',
  'b2222222-2222-4222-8222-222222222203',
  'a1111111-1111-4111-8111-111111111104',
  '2025-11-02',
  'Lira Tempestad no regresó del campamento.',
  'pendiente', null
),
-- Liga actual: 1 informe pendiente
(
  'f6666666-6666-4666-8666-666666666631',
  'c3333333-3333-4333-8333-333333333302',
  'd4444444-4444-4444-8444-444444444411',
  'b2222222-2222-4222-8222-222222222201',
  'a1111111-1111-4111-8111-111111111102',
  '2027-01-15',
  'Borrador: la torre aún gime. Pendiente de sellar.',
  'pendiente', null
);

insert into public.report_results (
  report_id, hero_id, enemies_defeated, treasure_gold, xp_gained, level_after, level_before, died, death_cause, notable_deed
) values
-- Cuervos m1
('f6666666-6666-4666-8666-666666666601', 'e5555555-5555-4555-8555-555555555501', 12, 180, 450, 2, 1, false, null, 'Rompió la línea de esqueletos'),
('f6666666-6666-4666-8666-666666666601', 'e5555555-5555-4555-8555-555555555502', 8, 90, 450, 2, 1, false, null, 'Incineró el espantapájaros'),
-- Cuervos m2
('f6666666-6666-4666-8666-666666666602', 'e5555555-5555-4555-8555-555555555501', 9, 220, 500, 3, 2, false, null, 'Negoció el peaje'),
('f6666666-6666-4666-8666-666666666602', 'e5555555-5555-4555-8555-555555555502', 6, 140, 500, 3, 2, false, null, 'Detectó la trampa del puente'),
-- Cuervos m3
('f6666666-6666-4666-8666-666666666603', 'e5555555-5555-4555-8555-555555555501', 18, 620, 800, 4, 3, false, null, 'Derribó al capitán renegado'),
('f6666666-6666-4666-8666-666666666603', 'e5555555-5555-4555-8555-555555555502', 10, 310, 800, 4, 3, false, null, 'Bola de fuego controlada'),
-- Cuervos m4
('f6666666-6666-4666-8666-666666666604', 'e5555555-5555-4555-8555-555555555501', 15, 900, 1100, 5, 4, false, null, 'Alzó la Corona de Musgo'),
('f6666666-6666-4666-8666-666666666604', 'e5555555-5555-4555-8555-555555555502', 11, 450, 1100, 4, 4, false, null, 'Descifró el puzzle de estaciones'),
-- Espadas
('f6666666-6666-4666-8666-666666666611', 'e5555555-5555-4555-8555-555555555511', 10, 340, 400, 2, 1, false, null, 'Botín limpio'),
('f6666666-6666-4666-8666-666666666611', 'e5555555-5555-4555-8555-555555555512', 7, 280, 400, 2, 1, false, null, 'Abrió la caja sin ruido'),
('f6666666-6666-4666-8666-666666666611', 'e5555555-5555-4555-8555-555555555513', 5, 100, 400, 2, 1, false, null, 'Bendijo a los heridos'),
('f6666666-6666-4666-8666-666666666612', 'e5555555-5555-4555-8555-555555555511', 8, 200, 480, 3, 2, false, null, 'Aguantó el puente'),
('f6666666-6666-4666-8666-666666666612', 'e5555555-5555-4555-8555-555555555512', 6, 160, 480, 3, 2, false, null, 'Flanqueó a los bandidos'),
('f6666666-6666-4666-8666-666666666612', 'e5555555-5555-4555-8555-555555555513', 2, 40, 200, 2, 2, true, 'Empalado por una mentira con forma de lanza', 'Cubrió la retirada'),
('f6666666-6666-4666-8666-666666666613', 'e5555555-5555-4555-8555-555555555511', 14, 500, 700, 4, 3, false, null, 'Vengó a Borgul'),
('f6666666-6666-4666-8666-666666666613', 'e5555555-5555-4555-8555-555555555512', 9, 360, 700, 3, 3, false, null, 'Robó las órdenes del campamento'),
-- Puerto
('f6666666-6666-4666-8666-666666666621', 'e5555555-5555-4555-8555-555555555523', 4, 80, 250, 3, 3, true, 'Despeñado en la cosecha de huesos', 'Intentó el atajo'),
('f6666666-6666-4666-8666-666666666621', 'e5555555-5555-4555-8555-555555555524', 6, 70, 250, 2, 2, false, null, 'Cubrió a Bran demasiado tarde'),
('f6666666-6666-4666-8666-666666666621', 'e5555555-5555-4555-8555-555555555525', 5, 90, 250, 3, 3, false, null, 'Sostuvo la línea'),
('f6666666-6666-4666-8666-666666666622', 'e5555555-5555-4555-8555-555555555524', 7, 120, 300, 3, 3, true, 'Flecha orca en el Paso de Hierro (réplica otoñal)', 'Última flecha al capitán'),
('f6666666-6666-4666-8666-666666666622', 'e5555555-5555-4555-8555-555555555525', 9, 200, 400, 4, 3, false, null, 'Sacó a los heridos'),
-- Informe actual (pendiente, sin validar): Torán/Mira
('f6666666-6666-4666-8666-666666666631', 'e5555555-5555-4555-8555-555555555501', 5, 60, 200, null, null, false, null, null),
('f6666666-6666-4666-8666-666666666631', 'e5555555-5555-4555-8555-555555555502', 3, 40, 200, null, null, false, null, null);

-- Validar informes pasados (dispara apply_validated_report)
update public.mission_reports
   set status = 'validado'
 where id in (
   'f6666666-6666-4666-8666-666666666601',
   'f6666666-6666-4666-8666-666666666602',
   'f6666666-6666-4666-8666-666666666603',
   'f6666666-6666-4666-8666-666666666604',
   'f6666666-6666-4666-8666-666666666611',
   'f6666666-6666-4666-8666-666666666612',
   'f6666666-6666-4666-8666-666666666613',
   'f6666666-6666-4666-8666-666666666621',
   'f6666666-6666-4666-8666-666666666622'
 );

-- Asegurar epitafios/estados seed (por si el trigger sobrescribe textos)
update public.heroes set
  status = 'caido',
  died_at = '2025-10-05',
  death_cause = 'Empalado por una mentira con forma de lanza',
  epitaph = 'Mintió una sola vez. Fue suficiente.',
  killed_in_report = 'f6666666-6666-4666-8666-666666666612'
where id = 'e5555555-5555-4555-8555-555555555513';

update public.heroes set
  status = 'caido',
  died_at = '2025-09-20',
  death_cause = 'Despeñado en la cosecha de huesos',
  epitaph = 'Quiso el oro. La tierra se lo quedó.',
  killed_in_report = 'f6666666-6666-4666-8666-666666666621'
where id = 'e5555555-5555-4555-8555-555555555523';

update public.heroes set
  status = 'caido',
  died_at = '2025-11-02',
  death_cause = 'Flecha orca en el Paso de Hierro (réplica otoñal)',
  epitaph = 'No huyó. Eso basta.',
  killed_in_report = 'f6666666-6666-4666-8666-666666666622'
where id = 'e5555555-5555-4555-8555-555555555524';

update public.heroes set status = 'retirado', retired_at = '2025-12-20'
where id = 'e5555555-5555-4555-8555-555555555503';

update public.heroes set status = 'retirado', retired_at = '2025-12-01'
where id = 'e5555555-5555-4555-8555-555555555525';

update public.heroes set level = 5, status = 'activo'
where id = 'e5555555-5555-4555-8555-555555555501';

update public.heroes set level = 4, status = 'activo'
where id = 'e5555555-5555-4555-8555-555555555502';

update public.heroes set level = 4, status = 'activo'
where id = 'e5555555-5555-4555-8555-555555555511';

update public.heroes set level = 3, status = 'activo'
where id = 'e5555555-5555-4555-8555-555555555512';

update public.heroes set level = 2, status = 'activo', validated = true,
  validated_by = 'a1111111-1111-4111-8111-111111111104', validated_at = now()
where id = 'e5555555-5555-4555-8555-555555555521';

-- Dejar Enya sin validar a propósito
update public.heroes set validated = false, validated_by = null, validated_at = null, status = 'activo', level = 2
where id = 'e5555555-5555-4555-8555-555555555522';

-- Fichas demo: asegura columnas de 20261208140000 y rellena atributos
alter table public.heroes
  add column if not exists game_system text not null default 'aventuras',
  add column if not exists attr_str int not null default 10,
  add column if not exists attr_dex int not null default 10,
  add column if not exists attr_con int not null default 10,
  add column if not exists attr_int int not null default 10,
  add column if not exists attr_wis int not null default 10,
  add column if not exists attr_cha int not null default 10,
  add column if not exists hp int not null default 1,
  add column if not exists hp_max int not null default 1,
  add column if not exists ac int,
  add column if not exists xp int not null default 0,
  add column if not exists gold numeric not null default 0,
  add column if not exists deity text,
  add column if not exists appearance text,
  add column if not exists sheet jsonb not null default '{}'::jsonb;

create table if not exists public.hero_inventory (
  id           uuid primary key default gen_random_uuid(),
  hero_id      uuid not null references public.heroes (id) on delete cascade,
  catalog_id   text,
  name         text not null,
  kind         text not null default 'gear',
  qty          int not null default 1,
  equipped     boolean not null default false,
  notes        text,
  stats        jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);

create table if not exists public.hero_spells (
  id           uuid primary key default gen_random_uuid(),
  hero_id      uuid not null references public.heroes (id) on delete cascade,
  catalog_id   text not null,
  prepared     boolean not null default false,
  notes        text,
  created_at   timestamptz not null default now(),
  unique (hero_id, catalog_id)
);

update public.heroes set
  game_system = 'aventuras',
  attr_str = 16, attr_dex = 12, attr_con = 14, attr_int = 10, attr_wis = 11, attr_cha = 13,
  hp = 28, hp_max = 28, ac = 4, gold = 120, xp = 8000
where id = 'e5555555-5555-4555-8555-555555555501';

update public.heroes set
  game_system = 'aventuras',
  attr_str = 8, attr_dex = 14, attr_con = 10, attr_int = 16, attr_wis = 12, attr_cha = 11,
  hp = 14, hp_max = 14, ac = 7, gold = 80, xp = 6000
where id = 'e5555555-5555-4555-8555-555555555502';

update public.heroes set
  game_system = 'cronicas',
  attr_str = 15, attr_dex = 12, attr_con = 14, attr_int = 9, attr_wis = 10, attr_cha = 11,
  hp = 22, hp_max = 22, ac = 5, gold = 200, xp = 4500
where id in (
  'e5555555-5555-4555-8555-555555555511',
  'e5555555-5555-4555-8555-555555555512',
  'e5555555-5555-4555-8555-555555555521'
);

delete from public.hero_inventory where hero_id in (
  'e5555555-5555-4555-8555-555555555501',
  'e5555555-5555-4555-8555-555555555502',
  'e5555555-5555-4555-8555-555555555511'
);
insert into public.hero_inventory (hero_id, catalog_id, name, kind, qty, equipped) values
  ('e5555555-5555-4555-8555-555555555501', 'ame-weapon-espada-larga', 'Espada larga', 'weapon', 1, true),
  ('e5555555-5555-4555-8555-555555555501', 'ame-armor-mallas', 'Cota de mallas', 'armor', 1, true),
  ('e5555555-5555-4555-8555-555555555502', 'ame-weapon-daga', 'Daga', 'weapon', 1, true),
  ('e5555555-5555-4555-8555-555555555502', 'ame-gear-libro-conjuros', 'Libro de conjuros', 'gear', 1, false),
  ('e5555555-5555-4555-8555-555555555511', 'crm-weapon-espada-larga', 'Espada larga', 'weapon', 1, true),
  ('e5555555-5555-4555-8555-555555555511', 'crm-armor-mallas', 'Cota de mallas', 'armor', 1, true);

delete from public.hero_spells where hero_id = 'e5555555-5555-4555-8555-555555555502';
-- Conjuros demo (ids del extract AME; si el id no coincide, el insert sigue siendo válido como referencia de catálogo)
insert into public.hero_spells (hero_id, catalog_id, prepared) values
  ('e5555555-5555-4555-8555-555555555502', 'ame-spell-proyectil-magico', true),
  ('e5555555-5555-4555-8555-555555555502', 'ame-spell-detectar-magia', true),
  ('e5555555-5555-4555-8555-555555555502', 'ame-spell-luz-permanente', true)
on conflict do nothing;

-- ---------------------------------------------------------------------
-- 7) Assignments liga actual (sin PDF binario)
-- ---------------------------------------------------------------------
insert into public.adventure_assignments (
  id, adventure_id, group_id, league_id, status, assigned_at, assigned_by, notes
) values
(
  'aa777777-7777-4777-8777-777777777701',
  'd4444444-4444-4444-8444-444444444411',
  'b2222222-2222-4222-8222-222222222201',
  'c3333333-3333-4333-8333-333333333302',
  'jugada', now() - interval '3 days',
  'a1111111-1111-4111-8111-111111111101',
  'Despacho demo Cuervos'
),
(
  'aa777777-7777-4777-8777-777777777702',
  'd4444444-4444-4444-8444-444444444411',
  'b2222222-2222-4222-8222-222222222202',
  'c3333333-3333-4333-8333-333333333302',
  'aceptada', now() - interval '2 days',
  'a1111111-1111-4111-8111-111111111101',
  null
),
(
  'aa777777-7777-4777-8777-777777777703',
  'd4444444-4444-4444-8444-444444444411',
  'b2222222-2222-4222-8222-222222222203',
  'c3333333-3333-4333-8333-333333333302',
  'enviada', now() - interval '1 day',
  'a1111111-1111-4111-8111-111111111101',
  null
),
(
  'aa777777-7777-4777-8777-777777777711',
  'd4444444-4444-4444-8444-444444444412',
  'b2222222-2222-4222-8222-222222222201',
  'c3333333-3333-4333-8333-333333333302',
  'enviada', now(),
  'a1111111-1111-4111-8111-111111111101',
  'Ventana próxima'
);

-- ---------------------------------------------------------------------
-- 8) Crónicas + solicitud request pendiente
-- ---------------------------------------------------------------------
insert into public.chronicles (slug, title, excerpt, body, league_id, author_id, published, published_at)
values
(
  'cierra-el-otono-de-la-marca',
  'Cierra el otoño de la Marca',
  'Los Cuervos de Robleda alzan la Corona de Musgo. El Cementerio gana tres nombres.',
  E'El edicto se cumplió.\n\nLos Cuervos de Robleda cerraron la Liga de Otoño con más gestas que lágrimas. Espadas del Ebro pelearon por el oro y pagaron con Borgul. Los Hijos del Puerto aprendieron que el mar no perdona.\n\nQue las canciones recuerden a Torán el Cortés, y que las lápidas no olviden a quienes no volvieron.',
  'c3333333-3333-4333-8333-333333333301',
  'a1111111-1111-4111-8111-111111111101',
  true, '2025-12-16'
),
(
  'se-abren-las-puertas-de-la-liga',
  'Se abren las puertas de la Liga',
  'El pregonero de Robleda ha clavado el edicto: la Liga de Invierno comienza.',
  E'Los vientos del norte soplan con fuerza sobre la Marca del Este.\n\nEl Consejo de Robleda ha decretado la apertura de la Liga de Invierno. Toda compañía que se precie puede inscribirse: sus gestas serán registradas, sus tesoros contados y sus caídos honrados.\n\nQue los dados os sean propicios.',
  'c3333333-3333-4333-8333-333333333302',
  'a1111111-1111-4111-8111-111111111101',
  true, now()
),
(
  'el-invierno-vuelve-a-llamar',
  'El invierno vuelve a llamar',
  'Las mesas de tres regiones ya tienen misión en el tablero.',
  E'Robleda, Zaragoza y A Coruña responden al edicto. Las primeras misiones cruzan el reino sin correo: solo el sello del Consejo en la bandeja del Director.',
  'c3333333-3333-4333-8333-333333333302',
  'a1111111-1111-4111-8111-111111111101',
  true, now()
);

insert into public.director_requests (user_id, motivation, status)
values (
  'a1111111-1111-4111-8111-111111111116',
  'Dirijo una mesa en el puerto los viernes. Quiero inscribir compañía propia en la próxima temporada.',
  'pendiente'
);

commit;
