# Créditos

## Planos de mazmorra

Todos los planos de la web se generan para la Liga con código propio, sin mapas de terceros:

- Cubiertas de la portada y de cada sala, Entrar y Registro: `components/GeneratedDungeon.tsx` sobre el generador `lib/dungeon.ts`.
- Plano de la web y migas de pan: `components/SiteDungeonMap.tsx` y `lib/site-dungeon.ts`.

Lo único ajeno son los símbolos clásicos de mazmorra (puertas, escaleras, ataúdes, mesas, cofres…): [Classic Dungeon Map Symbols](https://markgosbell.itch.io/classic-dungeon-map-symbols), de Mark Gosbell. CC0. Vectorizados con potrace (`scripts/vectorize-dungeon-symbols.py`) en `lib/dungeon-symbols.ts`.

## Ornamentos

| Archivo | Obra | Autor | Licencia |
|---|---|---|---|
| `public/arte/floron.webp` | Victorian divider 41 | WelshPixie | CC0 |

## Tipografías (`app/fonts/`, `@fontsource`)

- IM Fell English, de Igino Marini, a partir de los tipos de John Fell. SIL Open Font License 1.1.
- Source Serif 4, de Adobe. SIL Open Font License 1.1.

## Iconos (`public/icons/game-icons.svg`)

[game-icons.net](https://game-icons.net), de Lorc, Delapouite y colaboradores. Licencia [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Generado con `scripts/vector-icons.mjs` desde `@iconify-json/game-icons`.

## Marcas

Los logotipos de La Marca del Este, Aventuras en la Marca del Este y Crónicas de la Marca son de sus autores y editores. Las versiones en tinta de `public/brand/*-tinta.webp` son recoloreados de los originales.
