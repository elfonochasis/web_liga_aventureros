# La Liga de Aventureros · La Marca del Este

Web para organizar **La Liga de Aventureros**: una competición en la que distintas compañías (grupos de juego) cumplen las misiones que se les encargan y registran después enemigos derrotados, tesoros recuperados y experiencia ganada. Con esos datos la web genera clasificaciones, una narrativa común a través de crónicas y un cementerio con todos los héroes caídos.

### Diseño

La interfaz sigue los principios de los CRPG de 1996-1998 (Diablo, Baldur's Gate), no su arte, que es propiedad de sus autores:

- **Consola fija inferior** con orbes (enemigos abatidos y experiencia de toda la Liga), botones de piedra y un cuadro de información que describe lo que hay bajo el cursor.
- **Materiales pesados**: piedra y hierro con relieve de 1-2 px y un filete dorado. Texturas pixel art procedurales con paleta corta y tramado ordenado (`scripts/generate-textures.py`).
- **El color significa algo**, como los objetos de Diablo: rojo para muerte y peligro, azul para la experiencia, oro para el valor y gris para lo retirado. Todo lo demás es piedra, hueso y negro.
- **Datos en zócalos hundidos** y etiquetas discretas, como la hoja de personaje.
- **Pantallas completas**: el héroe es un *registro de personaje* (retrato con barra de estado, atributos y biografía), la compañía es un *grupo* con retratos en fila y las crónicas son un *diario* con iniciales iluminadas.
- **Portada como menú principal**, con selector animado a ambos lados de la opción.
- Tipografías pixel: Jacquard 24 y Jacquard 12 (gótica) para títulos y botones, Jersey 15 para el texto.

**Stack:** Next.js 16 (App Router, Server Actions) · Supabase (Postgres, Auth, RLS) · Tailwind CSS 4 · despliegue en Vercel.

---

## Perfiles

| Perfil | Qué puede hacer |
| --- | --- |
| **Gran Maestre** (`admin`) | Crear y editar ligas, publicar aventuras, admitir o rechazar inscripciones, **aprobar solicitudes de Director**, otorgar rangos, escribir crónicas y validar, reabrir o anular cualquier informe. |
| **Director de Juego** (`director`) | Fundar compañías, invitar jugadores con un código, inscribir la compañía en ligas, validar las hojas de los héroes, registrar los informes de misión con los resultados de cada héroe y validarlos. |
| **Aventurero** (`jugador`) | Crear y gestionar sus héroes, unirse a compañías, escribir epitafios, editar su perfil y **solicitar el rango de Director** desde su panel. |

## Flujo de la competición

1. Un **aventurero** puede solicitar ser Director; el **Gran Maestre** aprueba o rechaza en Consejo → Usuarios.
2. El **Gran Maestre** convoca una liga y publica sus aventuras.
3. Un **Director** funda su compañía y comparte el código de invitación con sus jugadores.
4. Los **jugadores** se unen a la compañía y crean sus héroes siguiendo las pautas de la liga.
5. El Director **valida** las hojas de los héroes y solicita la inscripción en la liga. El Gran Maestre la admite.
6. Tras cada sesión, el Director abre un **informe de misión**: anota para cada héroe los enemigos, el oro, la experiencia, el nivel final y si cayó en combate.
7. Al **validar** el informe, sus datos pasan a la clasificación, los niveles se actualizan y los caídos van al **cementerio**. Si el Gran Maestre anula un informe, se revierten niveles, bajas y puntos.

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
3. (Opcional) Ejecuta `supabase/seed.sql` para tener una liga de ejemplo con cuatro aventuras y una crónica.
4. En **Authentication → URL Configuration**:
   - **Site URL**: la URL de producción (p. ej. `https://liga.lamarcadeleste.com`).
   - **Redirect URLs**: añade `https://TU-DOMINIO/auth/callback` y `http://localhost:3000/auth/callback`.
5. Copia de **Project Settings → API** la *Project URL* y la clave *anon / publishable*.

### 2. Nombrar al primer Gran Maestre

Regístrate en la web y después ejecuta en el SQL Editor:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'tu-correo@ejemplo.com');
```

A partir de ahí, los rangos de Director se otorgan desde **Consejo → Usuarios**.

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
  cementerio/               Héroes caídos
  cronicas/ [slug]/         Narrativa de la competición
  heroes/[id]/  grupos/[id]/ Fichas públicas
  jugador/                  Panel del aventurero (+ actions.ts)
  director/                 Panel del director, compañías e informes (+ actions.ts)
  admin/                    Consejo: ligas, aventuras, informes, usuarios, crónicas (+ actions.ts)
  auth/                     Login, registro, callback y cierre de sesión
components/                 UI retro (consola, ventanas, orbes, lápidas, iconos, formularios)
public/ui/                  Texturas pixel art (piedra, muro, pergamino, marco de hierro, orbes)
lib/                        Cliente Supabase, auth, tipos, formato e iconos pixel
supabase/
  migrations/               Esquema, RLS, triggers y vistas de clasificación
  seed.sql                  Datos de ejemplo
scripts/pixelize-icons.py   Convierte iconos de game-icons.net en pixel art
scripts/generate-textures.py Genera las texturas de public/ui
proxy.ts                    Refresco de sesión y protección de rutas privadas
```

Los textos largos (reglas, pautas, crónicas, relatos) admiten un markdown ligero: `## título`, listas con `-`, `**negrita**` y `*cursiva*`.

### Añadir iconos

Los iconos proceden de [game-icons.net](https://game-icons.net) y se convierten a pixel art (rejillas de 16 y 24 píxeles). Para añadir más, amplía la lista `NAMES` de `scripts/pixelize-icons.py` y ejecuta:

```bash
pip install playwright && playwright install chromium
python3 scripts/pixelize-icons.py
```

## Créditos y licencias

- Iconos: [game-icons.net](https://game-icons.net), de Lorc, Delapouite y colaboradores, bajo licencia [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Adaptados a pixel art. La atribución aparece en el pie de la web; mantenla si reutilizas los iconos.
- Tipografías (servidas desde la propia web, sin llamadas a Google Fonts): Jacquard 24, Jacquard 12 y Jersey 15, bajo licencia SIL Open Font License.
- Texturas de la interfaz: originales, generadas con `scripts/generate-textures.py`.
- *Aventuras en la Marca del Este* es un juego de La Marca del Este.
