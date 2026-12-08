# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Aventurero (`jugador`)**: jugador de rol que crea y gestiona héroes, se une a una compañía, escribe epitafios de caídos y puede **solicitar** el rango de Director.
- **Director de Juego (`director`)**: organiza una compañía, valida hojas de héroes, inscribe el grupo en ligas y registra informes de misión.
- **Gran Maestre (`admin`)**: convoca ligas, publica aventuras, admite inscripciones, **aprueba o rechaza solicitudes de Director**, otorga rangos, escribe crónicas, valida/anula informes y **edita catálogos de reglas** (AME/Crónicas).

Público general (sin cuenta): consulta ligas, rankings, cementerio, crónicas, **muro de gestas**, gestas públicas y fichas de héroes/compañías; puede compartir enlaces (OG/Twitter).

## Product Purpose

**La Liga de Aventureros** es el juego organizado de *La Marca del Este* para **Aventuras en la Marca del Este** y **Crónicas de la Marca del Este**: fichas completas por reglamento, misiones, clasificaciones, crónicas y cementerio.

Éxito: que cada sesión de mesa se traduzca en datos confiables (informe validado), clasificación actualizada y memoria compartida (gestas, caídos, crónicas) sin que un jugador pueda falsear resultados ajenos a su rol.

## Positioning

No es un gestor genérico de campañas: es una **liga competitiva con reglas de puntuación configurables por liga**, roles de confianza (director valida, gran maestre arbitra) y una interfaz que se presenta como consola de CRPG de finales de los 90, no como panel administrativo moderno.

## Operating Context

1. Un aventurero puede solicitar el rango de Director; el Gran Maestre aprueba o rechaza desde el Salón del Consejo.
2. El Gran Maestre convoca una liga, publica aventuras (briefing/PDF) y despacha misiones in-app a compañías inscritas.
3. Un Director funda su compañía (región) y comparte el código de invitación.
4. Los jugadores se unen, crean héroes según las pautas de la liga y el Director valida las hojas.
5. El Director solicita inscripción; el Gran Maestre la admite.
6. El Director recibe la misión en bandeja (con pin en el mapa de la Marca si está situado), juega la mesa y abre un informe (enemigos, oro, PX, nivel, caídas).
7. Los datos alimentan rankings; los caídos van al cementerio. Anular un informe revierte niveles, bajas y puntos. Tras validar, el director puede enviar feedback (rating, dificultad sentida, horas, comentario) al Consejo.

Textos largos (reglas, pautas, crónicas) usan markdown ligero (`##`, listas, negrita/cursiva).

## Capabilities and Constraints

**Capacidades confirmadas**

- Auth: registro, login, callback OAuth/email, cierre de sesión (Supabase Auth).
- Paneles privados: `/jugador`, `/director`, `/admin` (y subrutas), con gate de rol en proxy y layouts.
- Solicitud de Director: tabla `director_requests` (pendiente/aprobada/rechazada); una pendiente por usuario.
- Despacho de misiones: `adventure_assignments` + PDF en bucket `adventure-pdfs` o `pdf_url`.
- Región y flag `is_online` en `groups`; directorio `/companias` (filtro online).
- Sistemas canónicos `aventuras` | `cronicas`; ficha con atributos, CA, PG, oro, XP; `hero_inventory` y `hero_spells`; catálogos `rule_*` + `rule_features` como fuente de verdad (seed `lib/rules` solo si BD vacía / import admin); forja con pool de atributos reordenable y bloqueo de equipo por proficiencia/requisitos.
- Forja restringida por liga (`?liga=slug`): `starting_level`, listas de clase/especie/alineamiento, métodos de atributos, `equipment_mode` free|packs + `league_equipment_packs`; hoja guarda `origin_league_id` / `equipment_pack_id`. Compañía multi-liga: elegibilidad por liga al asignar o validar (`allow_external_heroes`).
- CTAs del Consejo (`AdminActions`) en listados/fichas públicas de ligas y crónicas.
- Tienda por liga (`shop_*` en `leagues`, `league_shop_listings`): compra/venta con tasas y variación; pool compartido (ventas de jugadores vuelven al stock).
- Subida de nivel en panel jugador cuando `xp` alcanza la tabla de la clase; al validar informe se acumula XP/oro en ficha.
- Export ficha: PDF Liga y JSON Foundry `formatoVersion: 3` (`juego: alme|clme`).
- Ligas `format` temporada|oneshot + cupos/fechas/scoring_notes; misiones con `map_x/y`, `map_label`, multiplicador, tags, notas de director.
- Mapa público/admin/director: pins % sobre `marca-del-este.jpg`.
- Feedback `mission_feedback` (jugador y director) + `league_feedback` al finalizar; `RatingScale` 1–5; karma en perfil (`karma_events`).
- Dashboard `/admin/ligas/[id]/stats`.
- Reclutamiento `/reclutamiento`; variantes de aventura con rewards estructurados; share-copy por entidad.
- Social: `activity_events`, likes, comentarios, `group_follows`; muro `/gestas`; gesta pública `/gestas/[id]` (solo validados); ShareButtons + OG.
- Dominio público: ligas, rankings, cementerio, crónicas, compañías, gestas, fichas héroe/compañía.
- Puntuación por liga: puntos por enemigo, oro, PX, misión; penalización por héroe caído; cada gesta se multiplica por `adventures.points_multiplier` en las vistas `hero_league_stats` / `group_league_stats`.
- Estados: liga (`borrador`→`finalizada`), héroe (`activo`/`retirado`/`caido`), informe (`pendiente`/`validado`/`rechazado`), inscripción (`pendiente`/`aprobada`/`rechazada`), aventura (`borrador`/`publicada`/`archivada`), assignment (`enviada`→`reportada`).

**Constraints**

- Permisos de verdad en **Postgres RLS + triggers**, no solo en la UI.
- Un jugador no auto-valida héroes, no cambia su nivel ni se declara muerto/resucitado.
- Editar nombre/linaje/clase/compañía de un héroe ya validado lo deja de nuevo pendiente.
- Informes solo en ligas con inscripción aprobada; informe validado sellado para el director.
- Solo el Gran Maestre cambia rangos; códigos de invitación no son públicos.
- Tipografías e iconos self-hosted; no Google Fonts. Iconos game-icons.net (CC BY 3.0) pixelizados.
- Variables de entorno: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`.

**Terminología**

| Término | Significado |
| --- | --- |
| Liga | Competición con reglas y pesos de puntuación |
| Compañía / grupo | Mesa dirigida por un Director |
| Héroe | Personaje del aventurero |
| Aventura | Misión publicada en una liga |
| Informe | Registro de resultados de una sesión |
| Crónica | Narrativa publicada por el Gran Maestre |
| Cementerio | Vista de héroes caídos |

## Brand Commitments

- Nombre del producto: **La Liga de Aventureros**.
- Contexto de juego: **La Marca del Este** (*Aventuras en la Marca del Este* es un juego de La Marca del Este).
- Voz: registro de mesa de rol / CRPG (Gran Maestre, Director, aventurero, gestas, epitafios); español.
- Identidad visual vinculante (principios, no assets IP de terceros): interfaz inspirada en CRPG 1996–1998 (Diablo, Baldur's Gate) — materiales piedra/hierro, HUD inferior, color semántico — sin copiar arte propietario.
- Créditos obligatorios en pie: iconos CC BY 3.0 de game-icons.net.

## Evidence on Hand

- [`README.md`](README.md): producto, diseño, roles, seguridad, despliegue.
- [`app/globals.css`](app/globals.css): tokens y componentes CSS.
- [`lib/types.ts`](lib/types.ts): modelo de dominio TypeScript.
- [`supabase/migrations/20261203000000_liga_aventureros.sql`](supabase/migrations/20261203000000_liga_aventureros.sql): esquema, RLS, triggers, vistas.
- [`supabase/seed.sql`](supabase/seed.sql): datos de ejemplo opcionales.
- [`public/ui/`](public/ui/): texturas e orbes generados por `scripts/generate-textures.py`.
- No fabricar testimonios, métricas de jugadores ni claims de licencia del juego de mesa más allá de la mención de crédito del README.

## Product Principles

1. **Confianza por rol**: cada dato competitivo pasa por quien corresponde (jugador propone, director valida, gran maestre arbitra).
2. **La base de datos es la ley**: RLS y triggers protegen integridad aunque la UI falle.
3. **La competición deja memoria**: rankings, cementerio, crónicas y el muro de gestas son tan importantes como el registro de sesión.
6. **Reglamentos de apoyo**: los catálogos AME/Crónicas ayudan a la liga; no sustituyen los manuales.
4. **Interfaz de juego, no de SaaS**: la UI debe sentirse consola de CRPG, no dashboard genérico.
5. **Configuración por liga**: pesos de puntuación y pautas de creación son de la liga, no globales hardcodeados.

## Accessibility & Inclusion

- `lang="es"` en el documento.
- Respeto a `prefers-reduced-motion` (animaciones anuladas en CSS).
- Controles con `:focus-visible` en HUD y menú principal.
- No hay estándar WCAG formal fijado aún; futuras pantallas deben preservar contraste oro/hueso sobre piedra oscura y no depender solo del color para estados críticos (badges con etiqueta de texto).
