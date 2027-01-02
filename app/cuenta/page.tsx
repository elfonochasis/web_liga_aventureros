import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { DungeonNavForm } from "@/components/DungeonNavForm";
import { DUNGEON_NAV_COOKIE, parseDungeonNav } from "@/lib/dungeon-nav";
import { requireRole } from "@/lib/auth";
import { Empty, Flash, PageHeading, PageShell, Panel, Portrait } from "@/components/ui";
import { QuietTabs } from "@/components/QuietTabs";
import { SubmitButton } from "@/components/SubmitButton";
import { updateProfile } from "@/app/jugador/actions";
import { changePassword, requestAccountDeletion } from "@/app/cuenta/security-actions";
import { uploadMediaAction } from "@/app/cuenta/media-actions";
import { ImageStudio } from "@/components/ImageStudio";
import { PushOptIn } from "@/components/PushOptIn";
import { getVapidPublicKey } from "@/lib/push";
import { roleLabel, leagueStatusLabel } from "@/lib/format";
import type { DirectorRequest, Hero, LeagueStatus } from "@/lib/types";
import { DirectorRequestForm } from "@/components/DirectorRequestForm";
import { groupPublicPath } from "@/lib/slugs";

export const metadata: Metadata = { title: "Mi cuenta", robots: { index: false, follow: false } };

export default async function CuentaPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  const sp = await searchParams;
  const { supabase, user, profile } = await requireRole("any", "/cuenta");
  const karma = (profile as { karma?: number }).karma ?? 0;

  const [{ data: heroes }, { data: memberships }, unreadRes, { data: pendingDeletion }, { data: directorReq }] = await Promise.all([
    supabase
      .from("heroes")
      .select("id, name, level, status, portrait_url, groups(name)")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false })
      .limit(12),
    supabase.from("group_members").select("groups(id, slug, name, motto)").eq("player_id", user.id),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .is("read_at", null),
    supabase
      .from("account_deletion_requests")
      .select("id, created_at, status")
      .eq("user_id", user.id)
      .eq("status", "pendiente")
      .maybeSingle(),
    profile.role === "jugador"
      ? supabase.from("director_requests").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const unreadCount = unreadRes.error ? 0 : (unreadRes.count ?? 0);

  const groups = ((memberships ?? []) as unknown as { groups: { id: string; slug: string; name: string; motto: string | null } | null }[])
    .map((x) => x.groups)
    .filter((g): g is { id: string; slug: string; name: string; motto: string | null } => !!g);

  const groupIds = groups.map((g) => g.id);
  let leagues: { id: string; name: string; slug: string; status: LeagueStatus; group_name: string }[] = [];
  if (groupIds.length) {
    const { data: entries } = await supabase
      .from("league_entries")
      .select("status, groups(name), leagues(id, name, slug, status)")
      .in("group_id", groupIds)
      .eq("status", "aprobada");
    leagues = (entries ?? [])
      .map((e) => {
        const L = e.leagues as unknown as { id: string; name: string; slug: string; status: LeagueStatus } | null;
        const G = e.groups as unknown as { name: string } | null;
        if (!L) return null;
        return {
          id: L.id,
          name: L.name,
          slug: L.slug,
          status: L.status,
          group_name: G?.name ?? "Compañía",
        };
      })
      .filter(Boolean) as typeof leagues;
  }

  const heroRows = (heroes ?? []).map((h) => {
    const raw = h as {
      id: string;
      name: string;
      level: number;
      status: Hero["status"];
      portrait_url: string | null;
      groups: { name: string } | { name: string }[] | null;
    };
    const g = Array.isArray(raw.groups) ? raw.groups[0] ?? null : raw.groups;
    return {
      id: raw.id,
      name: raw.name,
      level: raw.level,
      status: raw.status,
      portrait_url: raw.portrait_url,
      groups: g,
    };
  });

  return (
    <PageShell width="read">
      <PageHeading
        icon="hood"
        title="Mi cuenta"
        subtitle={`Perfil, héroes, compañías y ligas. ${profile.display_name} · ${roleLabel[profile.role]} · ${karma} puntos de participación`}
        helpKey="cuenta"
      />
      <Flash ok={sp.ok} err={sp.err} />

      <QuietTabs
        className="mb-6"
        label="Atajos de cuenta"
        items={[
          { href: "/cuenta/notificaciones", label: `Notificaciones${unreadCount > 0 ? ` (${unreadCount})` : ""}` },
          { href: "/jugador", label: "Mis héroes" },
          { href: "/tutorial", label: "Tutorial" },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
        <Panel title="Perfil" icon="hood" helpKey="cuenta_perfil" id="perfil">
          <div className="mb-4">
            <p className="font-heading text-gold-bright">{profile.display_name}</p>
            <p className="text-sm text-muted">{roleLabel[profile.role]}</p>
          </div>
          <div className="mb-6">
            <ImageStudio
              kind="avatar"
              action={uploadMediaAction}
              currentUrl={profile.avatar_url}
              label="Imagen de perfil"
            />
          </div>
          <form action={updateProfile} className="flex flex-col gap-3">
            <input type="hidden" name="back" value="/cuenta" />
            <label className="field">
              <span>Nombre de jugador</span>
              <input className="input" name="display_name" defaultValue={profile.display_name} required maxLength={60} />
            </label>
            <label className="field">
              <span>Sobre mí</span>
              <textarea className="input" name="bio" rows={3} defaultValue={profile.bio ?? ""} />
            </label>
            <SubmitButton variant="btn-ghost">Guardar perfil</SubmitButton>
          </form>
        </Panel>

        <div className="flex flex-col gap-8">
          <Panel title="Héroes" icon="visored-helm" helpKey="cuenta_heroes">
            {heroRows.length === 0 && <Empty>Aún no has forjado ningún héroe.</Empty>}
            <ul className="flex flex-col gap-2">
              {heroRows.map((h) => (
                <li key={h.id}>
                  <Link href={`/jugador/heroes/${h.id}`} className="flex items-center gap-2 text-bone hover:text-gold">
                    <Portrait name={h.name} url={h.portrait_url} />
                    <span>
                      <strong>{h.name}</strong>
                      <span className="text-sm text-muted">
                        {" "}
                        · nv {h.level}
                        {h.groups?.name ? ` · ${h.groups.name}` : ""}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/jugador/heroes/nuevo" className="btn btn-sm mt-3">
              Forjar héroe
            </Link>
          </Panel>

          <Panel title="Compañías" icon="swords-emblem" id="companias" helpKey="cuenta_companias">
            {groups.length === 0 && <Empty>No perteneces a ninguna compañía.</Empty>}
            <ul className="flex flex-col gap-2">
              {groups.map((g) => (
                <li key={g.id}>
                  <Link href={groupPublicPath(g.slug)} className="text-gold hover:text-gold-bright">
                    {g.name}
                  </Link>
                  {g.motto && <span className="text-sm text-muted"> — {g.motto}</span>}
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Ligas inscritas" icon="knight-banner" id="ligas" helpKey="cuenta_ligas">
            {leagues.length === 0 && <Empty>Ninguna liga aprobada todavía.</Empty>}
            <ul className="flex flex-col gap-2">
              {leagues.map((L) => (
                <li key={`${L.id}-${L.group_name}`} className="flex flex-wrap justify-between gap-2">
                  <Link href={`/ligas/${L.slug}`} className="text-gold hover:text-gold-bright">
                    {L.name}
                  </Link>
                  <span className="text-sm text-muted">
                    {L.group_name} · {leagueStatusLabel[L.status] ?? L.status}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      {profile.role === "jugador" && (
        <Panel title="Dirigir partidas" icon="scroll-unfurled" id="dirigir" className="mt-4 mb-4">
          <DirectorRequestForm latest={(directorReq as DirectorRequest | null) ?? null} back="/cuenta#dirigir" />
        </Panel>
      )}

      {/* Sin claves de push en el servidor no hay nada que activar: no se enseña el panel. */}
      {getVapidPublicKey() && (
        <Panel title="Avisos del navegador" icon="scroll-quill" className="mt-4 mb-4">
          <PushOptIn vapidPublicKey={getVapidPublicKey()} />
        </Panel>
      )}

      <Panel title="Navegación por la mazmorra" icon="treasure-map" id="mazmorra" className="mb-4">
        <p className="mb-3">
          Bajo la cabecera, el camino por la mazmorra desde Inicio hasta la página en la que estás. Tu héroe es el círculo rojo.
        </p>
        <DungeonNavForm current={parseDungeonNav((await cookies()).get(DUNGEON_NAV_COOKIE)?.value)} />
      </Panel>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <Panel title="Cambiar contraseña" icon="key" id="password">
          <form action={changePassword} className="flex flex-col gap-3">
            <label className="field">
              <span>Contraseña actual</span>
              <input className="input" type="password" name="current_password" required autoComplete="current-password" />
            </label>
            <label className="field">
              <span>Nueva contraseña</span>
              <input
                className="input"
                type="password"
                name="new_password"
                required
                minLength={8}
                autoComplete="new-password"
              />
            </label>
            <label className="field">
              <span>Repetir nueva contraseña</span>
              <input
                className="input"
                type="password"
                name="new_password_confirm"
                required
                minLength={8}
                autoComplete="new-password"
              />
            </label>
            <SubmitButton variant="btn-ghost">Actualizar contraseña</SubmitButton>
          </form>
        </Panel>

        <Panel title="Borrar cuenta" icon="tombstone" id="borrar">
          {pendingDeletion ? (
            <p className="text-sm text-muted">
              Tienes una solicitud de borrado pendiente desde{" "}
              {new Date(pendingDeletion.created_at).toLocaleDateString("es-ES")}. La organización la revisará.
            </p>
          ) : (
            <>
              <p className="mb-3 text-sm text-muted">
                Envía una solicitud a la organización. Si diriges una compañía, debes ceder la dirección antes. El borrado es
                irreversible.
              </p>
              <form action={requestAccountDeletion} className="flex flex-col gap-3">
                <label className="field">
                  <span>Motivo (opcional)</span>
                  <textarea className="input" name="reason" rows={3} maxLength={500} />
                </label>
                <SubmitButton variant="btn-blood">Solicitar borrado de cuenta</SubmitButton>
              </form>
            </>
          )}
        </Panel>
      </div>
    </PageShell>
  );
}
