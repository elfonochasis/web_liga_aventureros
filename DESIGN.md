# DESIGN.md · La Liga de Aventureros

## Escena

Un manual de rol de la vieja escuela abierto sobre la mesa: papel crudo, tinta parda, rúbricas en rojo y grabados antiguos a toda página. La web es el libro de registro de la Liga, y cada sección es un capítulo con su lámina.

Sustituye por completo a la dirección pixel art anterior (consola de Diablo, orbes y biseles). No se recupera nada de ella.

## Principios

1. **Papel y tinta.** Fondo claro, texto oscuro. El rojo (rúbrica) marca lo que se pulsa o lo que importa; el ocre, lo secundario.
2. **Un grabado protagonista por pantalla.** Grande, en tinta, fundido con el papel (`mix-blend-mode: multiply`). Nunca un collage.
3. **Tipografía de imprenta.** IM Fell English para títulos; Source Serif 4 para todo lo demás, incluidos botones y etiquetas.
4. **Filetes, no cajas.** Hojas con borde de 1 px y título sobre filete doble. Sin biseles, sin sombras duras, sin esquinas redondeadas.
5. **Navegación de siempre.** Cabecera fija con secciones en escritorio; barra de pestañas inferior en móvil. Nada que adivinar.

## Tokens (`app/globals.css`)

Los nombres de los tokens se heredan de la versión anterior para que las utilidades de Tailwind sigan funcionando; los valores son nuevos.

| Token | Valor | Uso |
|---|---|---|
| `--paper` / `stone` | `#f4ecd9` | Fondo de página |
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
- **Lámina** (`PageHeading art="/arte/…"`): banda de grabado sobre el título de las secciones públicas.
- **Botones**: `.btn` (papel con filete), `.btn-blood` (acción principal, una por vista), `.btn-mana`, `.btn-ghost`. Altura mínima 44 px.
- **Estados** (`.badge-*`): versalitas con borde del color del estado; el texto siempre dice el estado.
- **Iconos**: game-icons en vector desde el sprite `public/icons/game-icons.svg` (`<Icon>`). Un solo set.
- **Separador**: `.fleuron` (florón grabado).

## Láminas por sección

| Sección | Grabado |
|---|---|
| Portada | Durero, *El caballero, la muerte y el diablo* |
| Ligas | Buytewech, *Ruinas de Huys te Kleef* |
| Mesas | Callot, *La taberna* |
| Salón de la Fama | Durero, *San Jorge* |
| Cementerio | Bresdin, *El caballero y la muerte* |
| Muro de gestas | Schongauer, *Batalla de Clavijo* |
| Entrar y registro | Piranesi, *Cárceles* |

Arte nuevo: solo de la biblioteca (`Documentos/Proyecto/assets`) o SVG; nada generado con IA. Pasarlo a tinta sobre blanco, WebP q≈58, como mucho 1200 px de ancho, y apuntarlo en `CREDITOS.md` y en `/creditos`.

## Reglas que se mantienen

- Fuentes alojadas en el proyecto; nada de Google Fonts.
- Áreas táctiles de 44 px como mínimo.
- Foco visible: anillo rojo de 2 px.
- Los estados no dependen solo del color.
- `prefers-reduced-motion` apaga animaciones y transiciones.

## Lo que no se hace

- Fondos oscuros, biseles, orbes, píxeles o `image-rendering: pixelated`.
- Varios grabados compitiendo en la misma pantalla.
- Títulos en negrita con IM Fell.
- Tarjetas redondeadas o con degradados.
