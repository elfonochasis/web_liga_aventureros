# La Liga de Aventureros · La Marca del Este

Web de **juego organizado de La Marca del Este**: la **Liga de Aventureros** para *Aventuras en la Marca del Este* y *Crónicas de la Marca del Este*. Las compañías cumplen misiones, forjan fichas completas (atributos, equipo, grimoire) y registran gestas; la web genera clasificaciones, crónicas y cementerio.

### Diseño

La interfaz sigue los principios de los CRPG de 1996-1998 (Diablo, Baldur's Gate), no su arte, que es propiedad de sus autores:

- **Consola fija inferior** con orbes (enemigos abatidos y experiencia de toda la Liga), botones de piedra y un cuadro de información que describe lo que hay bajo el cursor.
- **Materiales pesados**: piedra y hierro con relieve de 1-2 px y un filete dorado. Texturas pixel art procedurales con paleta corta y tramado ordenado (`scripts/generate-textures.py`).
- **El color significa algo**, como los objetos de Diablo: rojo para muerte y peligro, azul para la experiencia, oro para el valor y gris para lo retirado. Todo lo demás es piedra, hueso y negro.
- **Datos en zócalos hundidos** y etiquetas discretas, como la hoja de personaje.
- **Pantallas completas**: el héroe es un *registro de personaje* (retrato con barra de estado, atributos y biografía), la compañía es un *grupo* con retratos en fila y las crónicas son un *diario* con iniciales iluminadas.
- **Portada como menú principal**, con selector animado a ambos lados de la opción.
- Tipografías: **Cinzel** (títulos, botones, HUD) y **Source Serif 4** (cuerpo), self-hosted vía `@fontsource`.

**Stack:** Next.js 16 (App Router, Server Actions) · Supabase (Postgres, Auth, RLS) · Tailwind CSS 4 · despliegue en Vercel.

---

## Perfiles

| Perfil | Qué puede hacer |
| --- | --- |
| **Gran Maestre** (`admin`) | Crear y editar ligas (incl. tienda), enriquecer aventuras (briefing/PDF), **despachar misiones** a compañías inscritas, admitir inscripciones, **aprobar solicitudes de Director**, otorgar rangos, escribir crónicas, validar/anular informes y **CRUD de catálogos** (`/admin/reglas`: clases, especies, rasgos, ítems, conjuros). |
| **Director de Juego** (`director`) | Fundar compañías (con región), invitar jugadores, recibir misiones en bandeja, inscribir la compañía, validar héroes, registrar y validar informes (al validar se acumula PX/oro en ficha). |
| **Aventurero** (`jugador`) | Crear y gestionar héroes (forja libre o **`?liga=`** con reglas de la liga: nivel de entrada, clases/especies, packs de equipo), **subir de nivel**, comprar/vender en la **tienda de liga**, exportar **PDF Liga** / **JSON Foundry v3**, epitafios y solicitud de Director. |

## Flujo de la competición

1. Un **aventurero** puede solicitar ser Director; el **Gran Maestre** aprueba o rechaza en el Salón del Consejo / Usuarios.
2. El **Gran Maestre** convoca una liga, publica aventuras y **despacha** misiones (in-app) a las compañías admitidas; opcionalmente adjunta PDF (Storage o URL).
3. Un **Director** funda su compañía (región/provincia/ciudad) y comparte el código de invitación.
4. Los **jugadores** se unen y forjan héroes según las reglas de la liga (`/jugador/heroes/nuevo?liga=slug`); una compañía puede estar en varias ligas y cada una aplica sus restricciones.
5. El Director **valida** hojas, solicita inscripción; el Gran Maestre la admite.
6. El Director ve **Misiones recibidas**, abre el briefing/PDF y registra el **informe**.
7. Al **validar** el informe, datos a clasificación, **PX/oro acumulados en ficha**, caídos al cementerio. Anular revierte niveles, bajas y puntos. El jugador confirma **subida de nivel** en `/jugador/heroes/[id]/nivel` cuando tiene PX suficientes.

Directorio público: `/companias` (filtro por región u online). Muro social: `/gestas` (actividad + gestas públicas `/gestas/[id]`). Compartir: Telegram, WhatsApp, X, copiar y Web Share; Open Graph/Twitter cards.

Ligas **temporada** o **one-shot**; misiones con pin en el mapa de la Marca (`public/maps/marca-del-este.jpg`). El campo **× puntos** de cada aventura (`points_multiplier`) multiplica la contribución de esa gesta en la clasificación. Tras validar un informe, el director puede enviar **feedback** al Consejo; stats por liga en `/admin/ligas/[id]/stats`.

**Reglas en BD:** tablas `rule_*` (+ `rule_features`) son la fuente de verdad en runtime; `lib/rules` solo seed («Importar desde seed» en `/admin/reglas`). **Forja por liga:** `starting_level`, `allow_external_heroes`, listas de clase/especie/alineamiento, `attr_methods`, `equipment_mode` (`free`|`packs`) y `league_equipment_packs`; elegibilidad al asignar/validar héroes (`lib/leagues/hero-eligibility`). **Reclutamiento** `/reclutamiento`. **Variantes de misión** (`adventure_variants` + `player_brief`) con recompensas JSON; jugadores solo ven título/brief. **Feedback** 1–5 (misión y liga) + **karma** (`profiles.karma`, `karma_events`). **Tienda por liga:** stock en `league_shop_listings`, precios con % compra/venta (`/ligas/[slug]/tienda`, admin en `/admin/ligas/[id]/tienda`); compra/venta y subida de nivel vía RPC atómicas (`shop_buy_listing`, `shop_sell_inventory`, `hero_confirm_level_up`). **Export:** `/api/heroes/[id]/pdf` y `/api/heroes/[id]/foundry` (`formatoVersion: 3`, `alme`/`clme`). CTAs del Consejo (`AdminActions`) en páginas públicas de ligas/crónicas.

La puntuación es configurable por liga: puntos por enemigo, por moneda de oro, por PX, por misión completada y penalización por héroe caído.

## Seguridad

Todas las reglas de permisos viven en la base de datos (Row Level Security y triggers), no solo en la interfaz:

- Un jugador no puede validar sus propios héroes, cambiarse el nivel ni declararse muerto o resucitar.
- Si un jugador cambia nombre, linaje, clase o compañía de un héroe ya validado, el héroe vuelve a quedar pendiente de validación.
- Solo el director de la compañía (o el Gran Maestre) puede registrar informes, y únicamente en ligas donde la compañía está admitida.
- Un informe validado queda sellado para el director.
- Solo el Gran Maestre puede cambiar rangos.
- Los códigos de invitación no son públicos.

---

## Puesta en marcha

### 1. Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor**, ejecuta las migraciones de `supabase/migrations/` en orden (o con la CLI: `supabase link --project-ref TU_REF && supabase db push`).
   Incluye las de `20261207*` y `20261208*` (ficha, social, **rule_*** / `rule_features`, tienda de liga `league_shop_listings`, `points_multiplier`, bucket `rule-assets`, reglas de forja / `league_equipment_packs`).
3. (Opcional) Ejecuta `supabase/seed.sql` **solo después** de `20261208*`. Tras `rule_*`, el Consejo puede **Importar desde seed** en `/admin/reglas`.
4. En **Authentication → URL Configuration**:
   - **Site URL**: la URL de producción (p. ej. `https://liga.lamarcadeleste.com`).
   - **Redirect URLs**: añade `https://TU-DOMINIO/auth/callback` y `http://localhost:3000/auth/callback`.
5. Copia de **Project Settings → API** la *Project URL* y la clave *anon / publishable*.

### Seed demo

Password de todas las cuentas: `DemoLiga2027!`

| Email | Rol |
| --- | --- |
| `demo-admin@liga.local` | admin |
| `demo-dir1@liga.local` … `demo-dir3@liga.local` | director |
| `demo-j1@liga.local` … `demo-j6@liga.local` | jugador |

Re-ejecutar el seed limpia y recrea solo estos datos (UUIDs/slugs fijos). No sube PDFs binarios: usa `pdf_url` de ejemplo o null.

### 2. Nombrar al primer Gran Maestre

Si no usas el seed, regístrate y ejecuta en el SQL Editor:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'tu-correo@ejemplo.com');
```

A partir de ahí, solicitudes y rangos de Director se gestionan desde el **Salón del Consejo**.

### 3. Vercel

1. Importa este repositorio en [vercel.com/new](https://vercel.com/new) (detecta Next.js automáticamente).
2. Añade las variables de entorno:

| Variable | Valor |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave anon/publishable |
| `NEXT_PUBLIC_SITE_URL` | URL pública del sitio (para los correos de confirmación) |

3. Despliega. Si usas dominio propio, actualiza la *Site URL* y las *Redirect URLs* de Supabase.

### Desarrollo local

```bash
cp .env.example .env.local   # y rellena los valores
npm install
npm run dev                  # http://localhost:3000
```

---

## Estructura

```
app/
  page.tsx                  Salón principal
  ligas/ [slug]/            Ligas: resumen, reglas, creación de héroes, aventuras, clasificación, gestas
  rankings/                 Salón de la fama
  companias/                Directorio de mesas (filtro por región)
  cementerio/               Héroes caídos
  gestas/                   Muro de actividad + gesta pública /gestas/[id]
  cronicas/ [slug]/         Narrativa de la competición
  heroes/[id]/  grupos/[id]/ Fichas públicas (likes/comentarios; seguir compañía)
  jugador/                  Panel del aventurero (+ actions.ts, siguiendo)
  director/                 Mesa: misiones recibidas, compañías e informes (+ actions.ts)
  admin/                    Consejo: inbox, ligas, informes, usuarios, crónicas, **reglas**
  og/                       Imagen Open Graph dinámica
  auth/                     Login, registro, callback y cierre de sesión
components/                 UI retro + ShareButtons + SocialBlock
public/ui/                  Texturas pixel art (piedra, muro, pergamino, marco de hierro, orbes)
lib/                        Cliente Supabase, auth, tipos, formato, reglas, social
supabase/
  migrations/               Esquema, RLS, social, rule_*, Storage
  seed.sql                  Datos de ejemplo (demo AME/Crónicas)
lib/rules/                  Catálogos AME/Crónicas (JSON seed; carga preferente desde BD)
scripts/extract-marca-catalogs.mjs  Regenera catálogos desde markdown/OCR
scripts/audit-aventuras-catalog.mjs  Diff/parches OCR Caja Roja
scripts/audit-cronicas-catalog.mjs   Diff/parches OCR Crónicas
scripts/pixelize-icons.py   Convierte iconos de game-icons.net en pixel art
scripts/generate-textures.py Genera las texturas de public/ui
proxy.ts                    Refresco de sesión y protección de rutas privadas
```

Los catálogos de **Aventuras** y **Crónicas** son datos de apoyo a la Liga: no sustituyen los manuales. Tras `db push`, importa JSON desde el Consejo si las tablas `rule_*` están vacías (fallback a JSON en disco).

Los textos largos (reglas, pautas, crónicas, relatos) admiten un markdown ligero: `## título`, listas con `-`, `**negrita**` y `*cursiva*`.

### Añadir iconos

Los iconos proceden de [game-icons.net](https://game-icons.net) y se convierten a pixel art (rejillas de 16 y 24 píxeles). Para añadir más, amplía la lista `NAMES` de `scripts/pixelize-icons.py` y ejecuta:

```bash
pip install playwright && playwright install chromium
python3 scripts/pixelize-icons.py
```

## Créditos y licencias

- Iconos: [game-icons.net](https://game-icons.net), de Lorc, Delapouite y colaboradores, bajo licencia [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Adaptados a pixel art. La atribución aparece en el pie de la web; mantenla si reutilizas los iconos.
- Tipografías (servidas desde la propia web, sin llamadas a Google Fonts): Cinzel y Source Serif 4, bajo licencia SIL Open Font License.
- Mapa de apoyo: `public/maps/marca-del-este.jpg` (material de apoyo a la Liga; no sustituye mapas oficiales de los manuales).
- Texturas de la interfaz: originales, generadas con `scripts/generate-textures.py`.
- *Aventuras en la Marca del Este* y *Crónicas de la Marca del Este* son juegos de La Marca del Este. Esta web es herramienta de liga; los datos de reglas no sustituyen los manuales.
