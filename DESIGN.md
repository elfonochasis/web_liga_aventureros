# DESIGN.md · La Liga de Aventureros

## Escena

Un módulo de mazmorra clásico sobre la mesa: papel cuadriculado, tinta parda y rojo de rúbrica. La portada es la cubierta del módulo de la temporada (código, título, plano y sello con las fechas) y cada sección es una sala con su propia cubierta: banda de tinta con lo que contiene la sección, título y un plano generado para ella.

Sustituye a la dirección pixel art y a la de grabados del manual ilustrado. No se recupera nada de ellas salvo la paleta de papel y tinta.

## Principios

1. **Papel y tinta.** Fondo claro, texto oscuro. El rojo (rúbrica) marca lo que se pulsa o lo que importa; el ocre, lo secundario.
2. **Un plano protagonista por pantalla, siempre generado.** Ningún mapa de terceros: las cubiertas usan `GeneratedDungeon` (salas numeradas, puertas y mobiliario según la ambientación de la sección).
3. **Tipografía de imprenta.** IM Fell English para títulos; Source Serif 4 para todo lo demás, incluidos botones y etiquetas.
4. **Marco de módulo.** Cubiertas con borde de 2 px y segundo filete separado (`outline`), banda superior en tinta. Las hojas de datos, con borde de 1 px y título sobre filete doble. Sin biseles ni esquinas redondeadas.
5. **Navegación de siempre, con nombres claros.** Cabecera fija con cinco secciones (Inicio, Ligas, Compañías, Clasificación, Novedades) y, con sesión, Mis héroes, Dirigir y Administrar; barra de pestañas inferior en móvil. Cada sitio se llama igual en cabecera, móvil, migas, plano y cubiertas: los nombres salen de `lib/sections.ts`. Sin jerga en la navegación (nada de «Mesas», «Fama», «Gestas», «Consejo» ni «Sala 2»).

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
- **Cubierta de sección** (`PageHeading map={{ theme: "mesas" }} kicker={SECTIONS.companias.description}`): banda de tinta con la descripción de la sección (de `lib/sections.ts`), título, subtítulo y banda de plano; los hijos (pestañas) van al pie.
- **Cubierta de portada** (`.cover`, `app/page.tsx`): código de la liga activa («LI-27»), estado, título grande, plano generado (`theme="portada"`) y sello con las fechas.
- **Encuentros** (`.encounters`): lista numerada en casillas, como las claves de un módulo.
- **Botones**: `.btn` (papel con filete), `.btn-blood` (acción principal, una por vista), `.btn-mana`, `.btn-ghost`. Altura mínima 44 px.
- **Estados** (`.badge-*`): versalitas con borde del color del estado; el texto siempre dice el estado.
- **Iconos**: game-icons en vector desde el sprite `public/icons/game-icons.svg` (`<Icon>`). Un solo set.
- **Separador**: `.fleuron` (florón grabado).

## Planos generados

`GeneratedDungeon` (servidor) dibuja un plano con `lib/dungeon.ts`: salas en árbol desde la entrada, pasillos rectos, puertas y mobiliario según la ambientación. La semilla sale del título de la página y la ambientación, así que cada cubierta tiene siempre el mismo plano.

| Dónde | `theme` | Mobiliario |
|---|---|---|
| Portada | portada | trono, cofres, estatuas, pozos, trampas |
| Ligas | ligas | estatuas, cofres, trampas |
| Compañías | mesas | mesas, toneles, chimenea |
| Clasificación | fama | estatuas, trono, fuentes |
| Caídos | criptas | ataúdes, tumbas, altar; rastrillos y puertas secretas |
| Novedades (`cronicas`) | gestas | altares, cofres, jaulas |
| Entrar y Registro | puerta | farol, cofre, chimenea |

## Mapa del sitio

| Menú | Ruta | Contiene |
|---|---|---|
| Inicio | `/` | Portada: liga activa, crónicas, actividad, caídos |
| Ligas | `/ligas`, `/ligas/…` | Temporadas; cada liga con resumen, aventuras, clasificación y gestas |
| Compañías | `/mesas` (pestañas Directorio y Buscan jugadores), `/grupos/…` | Compañías y reclutamiento |
| Clasificación | `/fama` (pestañas por liga y Caídos), `/heroes/…` | Héroes y compañías por gestas; los caídos |
| Novedades | `/cronicas` y `/gestas` (pestañas Crónicas y Actividad) | Crónicas de la Liga y actividad reciente |
| Mis héroes · Dirigir · Administrar | `/jugador`, `/director`, `/admin` | Espacios personales según el rol, siempre visibles (sin interruptor de vista) |

Las rutas no cambian de nombre para no romper enlaces; lo que cambia es cómo se llaman en la interfaz.

## Navegación por la mazmorra (migas de pan)

La web entera es una mazmorra (`lib/site-dungeon.ts`): cada sección es una sala dibujada en casillas. El plano sigue el menú: el Inicio es el salón central, cada sección sale de él y las subsecciones (Caídos, Actividad, Cuenta) cuelgan de la suya, así que el camino más corto es la miga de pan. Bajo la cabecera, `DungeonCrumbs` muestra las migas de pan como salas en fila unidas por pasillos: del Inicio a la sala de la página y, si la página está dentro de la sección, una cámara de borde discontinuo con su título. El héroe (círculo rojo) se desliza a la última miga en cada navegación y el rastro rojo discontinuo recorre los pasillos.

- **Plano completo:** el botón «Plano» despliega `SiteDungeonMap` con el héroe caminando por los pasillos y el rastro de toda la visita (`sessionStorage`; «Nueva expedición» lo reinicia). Salas privadas con puerta cerrada si no hay acceso. El plano va en un trozo de JS aparte (`next/dynamic`): se descarga al pasar por el botón o abrirlo, y solo se dibuja en el servidor si la preferencia es «Plano completo».
- **Ajuste:** cookie `liga_mazmorra` (`franja` por defecto, `plano` para abrir siempre el plano, `off` para desactivarla). Se cambia en Cuenta › Navegación por la mazmorra y, sin cuenta, desde el pie de página. Es por navegador, no por cuenta.
- **Movimiento:** con `prefers-reduced-motion`, el héroe salta sin animar.
- **Páginas nuevas:** añade su prefijo a `ROUTES` en `lib/site-dungeon.ts`; lo que no encaje cae en el Inicio. Los tests (`npm test`) comprueban salas, pasillos y rutas.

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
