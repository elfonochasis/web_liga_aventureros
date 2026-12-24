---
name: La Liga de Aventureros
description: Consola CRPG de piedra y hierro para la liga de La Marca del Este
colors:
  gold: "#c8a85c"
  gold-bright: "#f0d48a"
  gold-dark: "#6b5328"
  blood: "#8e140e"
  blood-bright: "#e04a3a"
  mana: "#8a8aff"
  venom: "#7fbf5a"
  ash: "#9a917f"
  bone: "#e4dcc8"
  muted: "#a89a82"
  muted-strong: "#c9bda6"
  parchment: "#d3b880"
  ink: "#2b1d0e"
  stone: "#16130f"
  stone-light: "#2a241d"
  void: "#070605"
  socket: "#0b0908"
  white: "#f2ede2"
  fillet: "#a8843f"
  drop-cap-bg: "#5a140e"
  rank-silver: "#c9ccd2"
  rank-bronze: "#c08050"
  hp-ok: "#3f8a2a"
  candle-wax: "#efe6cf"
  candle-flame: "#ffb02e"
  mana-btn: "#14306e"
typography:
  display:
    fontFamily: "Cinzel, Georgia, serif"
    fontSize: "clamp(2.1rem, 6vw, 4.5rem)"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "0.02em"
  display-hero:
    fontFamily: "Cinzel, Georgia, serif"
    fontSize: "112px"
    fontWeight: 600
    lineHeight: 1.05
  display-menu:
    fontFamily: "Cinzel, Georgia, serif"
    fontSize: "46px"
    fontWeight: 600
    lineHeight: 1.2
  drop-cap:
    fontFamily: "Cinzel, Georgia, serif"
    fontSize: "64px"
    fontWeight: 600
    lineHeight: 1
  gothic:
    fontFamily: "Cinzel, Georgia, serif"
    fontSize: "30px"
    fontWeight: 600
    lineHeight: 1.2
  gothic-hud:
    fontFamily: "Cinzel, Georgia, serif"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: 1.2
  gothic-rank:
    fontFamily: "Cinzel, Georgia, serif"
    fontSize: "26px"
    fontWeight: 600
    lineHeight: 1.2
  gothic-btn:
    fontFamily: "Cinzel, Georgia, serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: "Source Serif 4, Iowan Old Style, Georgia, serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.55
  body-parchment:
    fontFamily: "Source Serif 4, Iowan Old Style, Georgia, serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.65
  body-sm:
    fontFamily: "Source Serif 4, Iowan Old Style, Georgia, serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Source Serif 4, Iowan Old Style, Georgia, serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.25
  label-sm:
    fontFamily: "Source Serif 4, Iowan Old Style, Georgia, serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.2
  label-xs:
    fontFamily: "Source Serif 4, Iowan Old Style, Georgia, serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.2
rounded:
  none: "0px"
spacing:
  socket-pad: "0.2rem 0.6rem"
  btn-pad: "0.55rem 1rem"
  panel-pad: "1.1rem 1.25rem 1.25rem"
  hud-gap: "14px"
  rule-body-pad: "0.65rem 0.75rem"
  rating-opt: "2.75rem"
  touch-min: "2.75rem"
components:
  button-primary:
    backgroundColor: "{colors.stone-light}"
    textColor: "{colors.gold}"
    rounded: "{rounded.none}"
    padding: "{spacing.btn-pad}"
  button-primary-hover:
    textColor: "{colors.gold-bright}"
  button-blood:
    backgroundColor: "{colors.blood}"
    textColor: "#f4d6c8"
    rounded: "{rounded.none}"
    padding: "{spacing.btn-pad}"
  button-mana:
    backgroundColor: "#14306e"
    textColor: "#d8e2ff"
    rounded: "{rounded.none}"
    padding: "{spacing.btn-pad}"
  button-ghost:
    backgroundColor: "{colors.socket}"
    textColor: "{colors.gold}"
    rounded: "{rounded.none}"
  panel:
    backgroundColor: "{colors.stone}"
    textColor: "{colors.bone}"
    rounded: "{rounded.none}"
    padding: "{spacing.panel-pad}"
  input:
    backgroundColor: "{colors.socket}"
    textColor: "{colors.white}"
    rounded: "{rounded.none}"
    padding: "0.45rem 0.7rem"
  badge:
    backgroundColor: "{colors.socket}"
    textColor: "{colors.gold}"
    rounded: "{rounded.none}"
    padding: "0.25rem 0.45rem"
  rule-card:
    backgroundColor: "transparent"
    textColor: "{colors.bone}"
    rounded: "{rounded.none}"
    padding: "0.35rem 0"
  rule-card-body:
    backgroundColor: "{colors.socket}"
    textColor: "{colors.bone}"
    rounded: "{rounded.none}"
    padding: "{spacing.rule-body-pad}"
  rating-opt:
    backgroundColor: "{colors.socket}"
    textColor: "{colors.ash}"
    rounded: "{rounded.none}"
    size: "{spacing.rating-opt}"
  rating-opt-on:
    backgroundColor: "{colors.socket}"
    textColor: "{colors.gold-bright}"
    rounded: "{rounded.none}"
    size: "{spacing.rating-opt}"
---

# Design System: La Liga de Aventureros

## Overview

**Creative North Star: "The Ironbound CRPG Console"**

La interfaz se comporta como la consola fija de un CRPG de 1996–1998: materiales de piedra y hierro con relieve duro, tipografía editorial legible (Cinzel + Source Serif 4), y un HUD anclado al borde inferior. No imita el arte propietario de Diablo o Baldur's Gate; toma sus **principios de interacción** (orbes, botones tallados, cuadro de información, pantallas de registro y diario) y los aplica a una liga de rol contemporánea.

La densidad es alta pero legible: datos en zócalos hundidos, etiquetas apagadas, paneles con marco de hierro. El color nunca es decorativo: rojo es peligro y muerte, azul es magia y experiencia, oro es valor y acción, gris es lo retirado. El resto del mundo es piedra, hueso y negro. En catálogos y feedback, la interacción se siente como sellos e inventarios tallados, no como UI SaaS.

**Key Characteristics:**
- Consola HUD fija inferior con orbes y cuadro de info
- Piedra/hierro texturizados + biseles de 1–2 px (sin soft glow)
- Color semántico tipo rareza de objeto
- Tipografías self-hosted: Cinzel (títulos/UI) + Source Serif 4 (cuerpo)
- Pantallas completas (ficha, diario, cementerio), no cards sueltas
- Catálogos expandibles (RuleCard) y sellos 1–5 (RatingScale)
- Entrada pública con `motion-rise` (anulable por reduced-motion)

## Colors

Paleta corta y semántica: cada acento comunica estado de juego; los neutros construyen el material. Fuente normativa: `@theme` en `app/globals.css`.

### Primary
- **League Gold** (`#c8a85c`): enlaces, títulos, botones de piedra, acciones por defecto.
- **Bright Relic** (`#f0d48a`): hover, rank 1, drop-cap, sello de rating activo.
- **Dim Filigree** (`#6b5328`): eyebrows, iconos HUD en reposo.

### Secondary
- **Blood Crust** (`#8e140e`) / **Open Wound** (`#e04a3a`): peligro, caídos, botones destructivos, `.t-red`.
- **Mana Glow** (`#8a8aff`): experiencia, estados pendientes, títulos de conjuro, `.t-magic`.

### Tertiary
- **Venom Mark** (`#7fbf5a`): éxito, activo, validado.
- **Ash Grey** (`#9a917f`): meta de RuleCard, rating en reposo, ranks bajos, `.t-grey`.

### Neutral
- **Dungeon Void** (`#070605`): fondo body con textura `wall.png`.
- **Cut Stone** (`#16130f`) / **Raised Stone** (`#2a241d`): paneles y relieves.
- **Socket Black** (`#0b0908`): zócalos hundidos, inputs, badges, cuerpo de RuleCard, sellos.
- **Bone Dust** (`#e4dcc8`): texto body.
- **Muted** (`#a89a82`) / **Muted Strong** (`#c9bda6`): ayudas y labels; strong para `stat-line` dt.
- **Parchment** (`#d3b880`) / **Ink** (`#2b1d0e`): diarios y crónicas.
- **Bone White** (`#f2ede2`): números y énfasis en piedra.
- **Gold Fillet** (`#a8843f`): focus rings y filetes del HUD.

### Named Rules
**The Meaning Color Rule.** El color acento solo aparece cuando significa algo (vida, magia, valor, retirada). No hay acentos “de marca” decorativos.

**The Stone Field Rule.** Fuera de pergamino, el campo es piedra/negro; el pergamino es la única superficie clara y se reserva a lectura narrativa.

## Typography

**Display / Gothic Font:** Cinzel (400/600)
**Body Font:** Source Serif 4 (400/600)

**Character:** Mayúsculas talladas Cinzel para títulos, botones, HUD y sellos de rating; Source Serif 4 para lectura larga y labels. Antialiasing suave en body; `font-synthesis: none`.

### Hierarchy
- **Display** (600, clamp ~2.1–4.5rem+, line-height ~1.1): `.title-epic`, menú principal; sombra dura `2px 2px 0 #000`.
- **Gothic / Title** (600, ~22–30px): `.panel-title`, `.btn`, HUD, ranks, opciones de RatingScale.
- **Rule title** (heading, ~1.05rem): título de RuleCard dentro del catálogo.
- **Body** (400, ~17–18px, 1.55): texto general sobre piedra; ~19px / 1.65 sobre pergamino.
- **Label** (600, ~14px / 0.875rem): `.label`, `.field > span`, headers de tabla; color muted-strong. Suelo de legibilidad ≥13px en UI densa (HUD compacto).

### Named Rules
**The Self-Hosted Type Rule.** Solo Cinzel y Source Serif 4 vía `@fontsource`, cargadas con `next/font/local` (sin `next/font/google`: el build no depende de Google). Prohibido Inter, Roboto, Arial, system UI como tipografía visible y Google Fonts en runtime.

## Layout

Shell: `main` flexible + footer muted + HUD fijo (`--hud-h: 124px`; `78px` bajo 1100px). El body reserva `padding-bottom: calc(var(--hud-h) + env(safe-area-inset-bottom) + 8px)`.

- **Portada:** marca + un headline + menú en el primer viewport, sin forzar pantalla vacía; la liga destacada asoma debajo; `motion-rise` en capas; contenido secundario en grid `max-w-7xl`.
- **Páginas internas:** `PageHeading` compacto (`title-tool`) + `PageShell` (`read` `max-w-4xl`, `list` `max-w-6xl`, `board` `max-w-7xl`) + paneles o `article.parchment`. El display grande (`title-epic`) queda para portada y, en menor medida, el hub de liga.
- **Ligas / Crónicas:** cabecera compacta + listados en panel/pergamino; ShareButtons junto a las acciones. Las pestañas del hub (`league-tabs`) son sticky bajo la esquina de cuenta.
- **Ficha de héroe:** retrato 3:4 + barra HP + stats en zócalos + biografía en pergamino; catálogos vía RuleCard.
- **Cementerio:** grid de lápidas (`clip-path: --tomb-shape`).
- **HUD desktop:** grid orbe | botones | info | botones | orbe (`max-width: 1280px`).
- **HUD &lt;1100px:** fila compacta de 5 (targets ~60px) + sheet expandible; `--hud-h: 78px`.
- **≤640px:** paneles/pergaminos con marco 12px y padding reducido; menú principal con targets ≥48px.

Ritmo: cabeceras de tablero compactas; gaps de panel ~1rem; filas `.rows` / `.rule-card` con línea grabada; sin cards flotantes en hero. Touch floor ~44px en botones y sellos.

## Elevation & Depth

Profundidad estructural por **biseles inset** y sombras duras pixeladas, no por blur ambient. El motion público es un rise-fade corto, no parallax ni glow.

### Shadow Vocabulary
- **Panel lift** (`box-shadow: 8px 8px 0 rgba(0,0,0,.55)`): paneles y pergaminos.
- **Raised bevel** (`inset 2px 2px 0 #7a6e5c, inset -2px -2px 0 #0d0b09`): botones y HUD.
- **Socket sink** (`inset 2px 2px 0 #000, inset -2px -2px 0 #3a3229`): inputs, sockets, info HUD, cuerpo de RuleCard, sellos de rating.
- **Row etch** (`border-bottom: 2px solid #000` + `box-shadow: 0 1px 0 #2a241d`): filas de catálogo y RuleCard.
- **HUD fillet stack** (`0 -2px 0 #000, 0 -4px 0 #a8843f, 0 -6px 0 #5a4319, 0 -8px 0 #000`): borde superior de la consola.
- **Type stamp** (`text-shadow: 2px 2px 0 #000`): títulos display y valores de orbe.

### Named Rules
**The Hard Edge Rule.** Ningún soft shadow, glow difuso ni degradado “premium”. Relieve de 1–2 px o nada.

## Shapes

Esquinas **cuadradas** (`border-radius: 0`). Forma por material: `border-image` de marco de hierro (16px paneles, 6px retratos/icon-slots). Silueta firma: lápida (`--tomb-shape` polygon) y orbes circulares por asset PNG. Sellos de rating: cuadrados 2.5rem. Sin pills `rounded-full`.

## Components

### Buttons
- **Shape:** cuadrados, borde 2px negro, bisel inset.
- **Primary (`.btn`):** piedra texturizada, texto oro Cinzel (~22px). Ejecuta una acción.
- **Hover / Focus:** texto `gold-bright`, borde filete `#a8843f`.
- **Active:** bisel invertido + `translate(1px,1px)`.
- **Blood / Mana / Ghost / Sm:** variantes semánticas; ghost = socket hundido (también ShareButtons).
- **Jerarquía:** `.btn` ejecuta; `quiet-tab` navega entre vistas; `quiet-link` es destino secundario (exportar, volver, ver más).
- **Sangre:** solo peligro o convocatoria urgente del Consejo; las acciones de forja e inscripción del hub van en oro/piedra.

### Chips / Badges
- **Style:** socket hundido, texto de color semántico (gold/blood/mana/venom/ghost), sin píldora redondeada.
- **State:** comunica status de héroe, liga, informe, inscripción, validación.

### Cards / Containers
- **Panel:** piedra + `frame.png` border-image 16px + sombra dura; título gothic centrado en franja negra.
- **Parchment:** fondo pergamino + marco; tipografía tinta; drop-cap iluminada en crónicas.
- **No card chrome** sin interacción: preferir panel o pergamino de pantalla completa.

### Inputs / Fields
- **Style:** `.input` en socket negro, ~18px Source Serif 4, sin radius.
- **Focus:** borde filete dorado `#a8843f`.
- **Checkbox:** 18px; checked = blood-bright.

### Navigation
- **HUD:** botones gothic 2×N, active con borde filete e inset invertido; info central al hover.
- **Menú principal:** Cinzel display ~46px (34px móvil), selectores animados a los lados (ocultos en móvil).
- **Admin:** `AdminNav` sobre el mismo vocabulario de botones.

### Signature: Orbs & Portrait
- Orbes 104–112px con assets `orb-*.png` y valor blanco con sombra dura.
- Retrato 3:4 con marco fino; caído en grayscale; barra HP 8px (ok / retired / dead).

### Signature: Tomb
- Lápida con clip-path, velas con flicker (anulable por reduced-motion), epitafio en bone.

### Signature: RuleCard
- Fila de catálogo expandible (`<details>`): summary con título gothic + meta ash + acciones; cuerpo en socket con `RichText` y dl de stats.
- Línea grabada entre ítems (mismo etch que `.rows`); sin marco de panel por ítem.
- Variantes: ítem, conjuro (título mana), genérico con link opcional.

### Signature: RatingScale
- Cinco sellos cuadrados 2.5rem (1–5) en socket; activo = oro brillante + filete + bisel invertido.
- Labels: Muy pobre → Excelente; input hidden para server actions.
- No estrellas ni sliders genéricos.

### Fold (fila plegable)
- `details.fold > summary.fold__summary`: título siempre visible + chevron de filete; el formulario o detalle se abre bajo demanda.
- Úsalo para **tareas secundarias o repetitivas** dentro de una pantalla (valoraciones pendientes, corregir un héroe, revisar un informe ya decidido, fundar otra compañía, editar el edicto de una liga ya convocada).
- Acciones destructivas o que revierten datos (anular, apartar) **nunca a un toque**: plegadas y/o con `ConfirmSubmitButton`.

### Forge slot
- Casilla hueca 3:4 (borde discontinuo, yunque) al final de la rejilla de héroes: crear es «una casilla más del inventario», no un panel aparte.

### Page index
- La edición de liga usa `SectionTabs` (Edicto, Packs, Aventuras, Zona de peligro). El hash `#edicto` / `#packs` / `#aventuras` / `#peligro` abre esa pestaña.

### Prioridad de contenido
- Cada pantalla abre con **lo que su nombre promete** («Mis héroes» empieza por los héroes; el Salón abre una liga con datos). Paneles vacíos secundarios (retirados, caídos) no se renderizan.
- Orbes del HUD: cifras propias si el aventurero tiene gestas («Tus enemigos», «Tu XP»); si no, totales de la Liga. Nunca un orbe a cero sin significado.

### Signature: ShareButtons
- Grupo de `btn btn-ghost btn-sm` (nativo / Telegram / WhatsApp / X / copiar) bajo títulos públicos; copy desde `lib/share-copy`.

### Motion
- **`motion-rise`:** `rise-fade` 0.55s `cubic-bezier(0.2, 0, 0, 1)`; delays 0.1s / 0.2s.
- **Pentacle spin / candle flicker / btn press:** firmas previas del HUD y cementerio.
- Todo anulado bajo `prefers-reduced-motion`.

## Do's and Don'ts

### Do:
- **Do** reutilizar `.panel`, `.btn`, `.parchment`, `.socket`, badges, `Hud`, `RuleCard` y `RatingScale`.
- **Do** asignar color solo con significado (oro / sangre / mana / venom / ash).
- **Do** generar texturas nuevas vía `scripts/generate-textures.py` e iconos vía `scripts/pixelize-icons.mjs`.
- **Do** respetar `prefers-reduced-motion` y el espacio reservado al HUD.
- **Do** renderizar textos largos con `RichText` (markdown ligero), no HTML libre.
- **Do** usar ShareButtons + `lib/share-copy` en superficies públicas compartibles.
- **Do** mantener targets táctiles ≥44px y texto de UI ≥13px (body ≥16px) en móvil. El suelo de 13px está en el tema (`--text-xs: 0.8125rem`); las etiquetas del HUD y la esquina de cuenta también lo respetan.
- **Do** usar un solo `h1` visible por página (en el hub de liga lo pinta el layout con el nombre).
- **Do** usar `PageHeading level={2}` en subpáginas cuyo layout ya pinta el `h1` (hub de liga).
- **Do** en listados: un `h2` de sección y el título del ítem como enlace, no un heading por fila.
- **Do** reutilizar `QuietTabs`, `FilterBar`, `ActivityFeedList` y `DecisionRow` donde el markup ya se repetía.

### Don't:
- **Don't** introducir cards planas, soft gradients, glow, pills redondeadas ni tipografías Inter/Roboto/system.
- **Don't** cargar Google Fonts ni suavizar antialiasing del body.
- **Don't** sustituir el HUD inferior por una nav superior genérica.
- **Don't** copiar assets o arte de Diablo/Baldur's Gate (principios sí; IP no).
- **Don't** inventar acentos de color fuera de la semántica documentada.
- **Don't** usar selects/estrellas genéricos para valoración ni cards chrome para filas de catálogo.
- **Don't** repetir en el HUD las pestañas del hub de liga: el HUD es destino global; `LeagueTabs` es la sección.
