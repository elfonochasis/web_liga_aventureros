-- =====================================================================
--  Datos de ejemplo: una liga, sus aventuras y una crónica inaugural.
--  Ejecútalo después de la migración (SQL Editor de Supabase).
-- =====================================================================

insert into public.leagues (
  slug, name, tagline, description, game_system, rules, hero_creation_guidelines,
  periodicity, prizes, max_level, starts_on, ends_on, status
) values (
  'liga-de-invierno-2027',
  'Liga de Invierno de la Marca',
  'Cuando la nieve cubre Robleda, solo los valientes se atreven a salir de la taberna.',
  'La primera gran liga de aventureros de la Marca del Este. Las compañías de todo el reino competirán por gloria, oro y un lugar en las canciones de los bardos.',
  'Aventuras en la Marca del Este',
  E'## Reglas generales\n- Cada grupo debe estar dirigido por un Director inscrito en la web.\n- Las misiones se juegan en el orden publicado; no se puede repetir una misión.\n- El Director registra el informe en un máximo de 7 días tras la sesión.\n- Solo cuentan los informes validados.\n\n## Puntuación\n- 1 punto por enemigo derrotado.\n- 1 punto por cada 100 mo de tesoro recuperado.\n- 1 punto por cada 100 PX ganados.\n- 10 puntos por misión completada.\n- -25 puntos por cada héroe caído.',
  E'- Nivel inicial 1, generación de características 4d6 descartando el menor, en orden.\n- Razas y clases de la Caja Roja.\n- Equipo inicial según las reglas básicas; sin objetos mágicos.\n- Cada jugador puede tener un único héroe activo por grupo.\n- Un héroe caído puede ser sustituido por uno nuevo de nivel 1.',
  'Una misión cada dos semanas',
  E'1º puesto: lote de manuales de La Marca del Este firmado por los autores.\n2º puesto: pantalla del Director.\n3º puesto: set de dados de la Liga.\nMención especial: el héroe caído más épico tendrá un lugar en la próxima crónica oficial.',
  10, '2027-01-08', '2027-04-30', 'inscripcion'
);

insert into public.adventures (league_id, title, summary, difficulty, recommended_level, order_index)
select id, t.title, t.summary, t.difficulty, t.lvl, t.ord
from public.leagues,
(values
  ('El Lamento de la Torre Hundida', 'Algo se agita bajo las aguas heladas del lago de Robleda. Los pescadores no regresan.', 1, '1-2', 1),
  ('La Cripta del Rey Sin Nombre', 'Una tumba olvidada ha sido profanada. Los muertos caminan por los campos de Marvalar.', 2, '2-3', 2),
  ('Sombras sobre el Paso de Hierro', 'Los orcos de la Montaña Negra bajan por el paso. Una caravana espera escolta.', 3, '3-4', 3),
  ('El Corazón del Dragón Blanco', 'La bestia que trajo el invierno duerme en su cubil. Es hora de despertarla.', 5, '5+', 4)
) as t(title, summary, difficulty, lvl, ord)
where slug = 'liga-de-invierno-2027';

insert into public.chronicles (slug, title, excerpt, body, league_id, published, published_at)
select 'se-abren-las-puertas-de-la-liga',
  'Se abren las puertas de la Liga',
  'El pregonero de Robleda ha clavado el edicto en la puerta de la taberna: la Liga de Invierno comienza.',
  E'Los vientos del norte soplan con fuerza sobre la Marca del Este, y con ellos llegan rumores de cosas antiguas que despiertan.\n\nEl Consejo de Robleda ha decretado la apertura de la Liga de Invierno. Toda compañía que se precie puede inscribirse ante el escribano: sus gestas serán registradas, sus tesoros contados y sus caídos honrados en el Cementerio de los Héroes.\n\nQue los dados os sean propicios.',
  id, true, now()
from public.leagues where slug = 'liga-de-invierno-2027';
