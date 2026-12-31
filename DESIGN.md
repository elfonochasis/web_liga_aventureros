# DESIGN.md · La Liga de Aventureros

## Escena

Un módulo de mazmorra clásico sobre la mesa: papel cuadriculado, tinta parda y rojo de rúbrica. La portada es la cubierta del módulo de la temporada (código, título, mapa y sello con las fechas) y cada sección es una sala con su propia cubierta: banda de tinta con código (S1, S2…), título y el plano de esa sala.

Sustituye a la dirección pixel art y a la de grabados del manual ilustrado. No se recupera nada de ellas salvo la paleta de papel y tinta.

## Principios

1. **Papel y tinta.** Fondo claro, texto oscuro. El rojo (rúbrica) marca lo que se pulsa o lo que importa; el ocre, lo secundario.
2. **Un mapa protagonista por pantalla.** Plano de mazmorra a tinta, enmarcado en la cubierta y fundido con el papel (`mix-blend-mode: multiply`). Nunca un collage.
3. **Tipografía de imprenta.** IM Fell English para títulos; Source Serif 4 para todo lo demás, incluidos botones y etiquetas.
4. **Marco de módulo.** Cubiertas con borde de 2 px y segundo filete separado (`outline`), banda superior en tinta. Las hojas de datos, con borde de 1 px y título sobre filete doble. Sin biseles ni esquinas redondeadas.
5. **Navegación de siempre.** Cabecera fija con secciones en escritorio; barra de pestañas inferior en móvil. Nada que adivinar.

## Tokens (`app/globals.css`)

Los nombres de los tokens se heredan de la versión anterior para que las utilidades de Tailwind sigan funcionando; los valores son nuevos.

| Token | Valor | Uso |
|---|---|---|
| `--paper` / `stone` | `#f4ecd9` | Fondo de página, con cuadrícula de 24 px (`--grid`) |
| `--paper-2` / `parchment` | `#fbf6ea` | Hojas (`.panel`), cabecera, campos |
| `--paper-sunk` | `#efe4cb` | Huecos de datos |
| `--line` / `stone-light` | `#d6c49f` | Filetes |
| `--line-strong` | `#a88f63` | Bordes de botón, filete de cabecera |
| `--ink` / `bone` | `#2b1e14` | Texto |
| `muted-strong` | `#5a4936` | Texto secundario |
| `muted` | `#6e5d48` | Pies, fechas |
| `--rubric` / `blood` / `gold-bright` | `#9b2c1c` | Enlaces, acción principal, estado activo |
| `gold` | `#7c5a1c` | Iconos, cifras de puntos |
| `mana` | `#2e4a86` | Acción secundaria fuerte (aprobar) |
| `venom` | `#3d6a2c` | Estado correcto, inscripción abierta |

Todos los pares de texto sobre papel superan 4,5:1 (comprobado con axe en 23 páginas, sin infracciones).

## Tipografía

- Títulos (`h1`–`h4`, `.title-tool`, `.title-epic`, `.panel-title`): IM Fell English 400. Solo tiene peso normal: no pedirle 600.
- Cuerpo, botones, pestañas, etiquetas: Source Serif 4 (400, 400 cursiva, 600).
- Etiquetas (`.label`, `.badge`, cabeceras de tabla): versalitas con `letter-spacing`, 13 px como mínimo.
- Texto de interfaz nunca por debajo de 13 px.

## Componentes

- **Cabecera** (`.topbar`, `components/Hud.tsx`): marca en tinta, secciones públicas (`.topnav__link`, subrayado rojo en la activa), zona personal y cuenta (`AccountCorner`). Entre 1024 y 1365 px la cuenta pasa a iconos.
- **Barra de pestañas** (`.tabbar`, solo < 1024 px): Inicio, Ligas, Mesas, Héroes o Entrar, y «Más» con el resto.
- **Hoja** (`.panel`): papel claro, filete de 1 px, sombra difusa. En `.card-link` se eleva 2 px al pasar el ratón.
- **Cubierta de sala** (`PageHeading art="/mapas/…" code="S2" kicker="Sala 2 · …"`): banda de tinta con código, título, subtítulo y banda de mapa; los hijos (pestañas) van al pie.
- **Cubierta de portada** (`.cover`, `app/page.tsx`): código de la liga activa («LI-27»), estado, título grande, mapa de la Calavera de Akhmer y sello con las fechas.
- **Encuentros** (`.encounters`): lista numerada en casillas, como las claves de un módulo.
- **Botones**: `.btn` (papel con filete), `.btn-blood` (acción principal, una por vista), `.btn-mana`, `.btn-ghost`. Altura mínima 44 px.
- **Estados** (`.badge-*`): versalitas con borde del color del estado; el texto siempre dice el estado.
- **Iconos**: game-icons en vector desde el sprite `public/icons/game-icons.svg` (`<Icon>`). Un solo set.
- **Separador**: `.fleuron` (florón grabado).

## Mapas por sala

| Sala | Código | Mapa (Dyson Logos) |
|---|---|---|
| Portada | código de la liga | Skull Maze of Akhmer |
| Ligas | S1 | Forbidden Halls |
| Mesas | S2 | The Long Halls of Taqash-Thesk |
| Salón de la Fama | S3 | The Halls of Lost Heroes |
| Cementerio | S4 | The Undercrofts of Githaleon |
| Muro de gestas | S5 | Black Armoury of the Mad King |
| Entrar y registro | — | Gateway of the Twin Demons |

Arte nuevo: solo de la biblioteca (`Documentos/Proyecto/assets/mapas`) o SVG; nada generado con IA. Teñir a tinta (`#2b1e14` sobre blanco), WebP q≈55, como mucho 1400 px, y citar a Dyson Logos con el enlace del mapa en `CREDITOS.md` y en `/creditos`.

## Mapa de la expedición

La web entera es una mazmorra (`lib/site-dungeon.ts`): cada sección es una sala dibujada a mano en casillas y los pasillos unen las secciones que se enlazan entre sí. El visitante es el héroe, un círculo rojo que camina por los pasillos (camino más corto) hasta la sala de la página que abre, y deja un rastro discontinuo rojo con cada pasillo recorrido.

- **Plano:** `SiteDungeonMap` (servidor, sin JS). Salas privadas (Tus héroes, Aposentos, Mesa del Director, Consejo) con puerta cerrada con llave si el visitante no puede entrar. En el plano ampliado cada sala es un enlace.
- **Héroe y rastro:** `HeroTrail` (cliente). El rastro vive en `sessionStorage` y se borra al cerrar la pestaña; «Nueva expedición» lo reinicia. Animación de 0,45 a 1,8 s; con `prefers-reduced-motion` el héroe salta sin animar.
- **Dónde:** minimapa fijo abajo a la derecha (250 px), ampliable a 760 px y plegable a un botón redondo. En pantallas de menos de 1200 px empieza plegado, encima de la barra de pestañas. El estado elegido se recuerda durante la visita; Escape reduce el mapa ampliado.
- **Páginas nuevas:** añade su prefijo a `ROUTES` en `lib/site-dungeon.ts`; lo que no encaje cae en el Gran salón. Para una sala nueva, dale casillas que no pisen otras y un pasillo; los tests (`npm test`) lo comprueban.

## Reglas que se mantienen

- Fuentes alojadas en el proyecto; nada de Google Fonts.
- Áreas táctiles de 44 px como mínimo.
- Foco visible: anillo rojo de 2 px.
- Los estados no dependen solo del color.
- `prefers-reduced-motion` apaga animaciones y transiciones.

## Lo que no se hace

- Fondos oscuros, biseles, orbes, píxeles o `image-rendering: pixelated`.
- Varios mapas compitiendo en la misma pantalla, o un mapa sin cubierta que lo enmarque.
- Títulos en negrita con IM Fell.
- Tarjetas redondeadas o con degradados.
