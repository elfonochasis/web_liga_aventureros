import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { Flash, PageHeading, Panel, Portrait } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { updateProfile } from "@/app/jugador/actions";
import { PushOptIn } from "@/components/PushOptIn";
import { getVapidPublicKey } from "@/lib/push";
import { roleLabel, leagueStatusLabel } from "@/lib/format";
import type { Hero, LeagueStatus } from "@/lib/types";
import { groupPublicPath } from "@/lib/slugs";

export const metadata: Metadata = { title: "Mi cuenta" };

export default async function CuentaPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  const sp = await searchParams;
  const { supabase, user, profile } = await requireRole("any", "/cuenta");
  const karma = (profile as { karma?: number }).karma ?? 0;

  const [{ data: heroes }, { data: memberships }, unreadRes] = await Promise.all([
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
    <div className="mx-auto max-w-4xl px-4 py-10">
      <PageHeading
        icon="hood"
        title="Mi cuenta"
        subtitle={`Perfil, héroes, compañías y ligas. ${profile.display_name} · ${roleLabel[profile.role]} · karma ${karma}`}
        helpKey="cuenta"
      />
      <Flash ok={sp.ok} err={sp.err} />

      <div className="mb-6 flex flex-wrap gap-2">
        <Link href="/cuenta/notificaciones" className="btn btn-sm">
          Notificaciones{unreadCount > 0 ? ` (${unreadCount})` : ""}
        </Link>
        <Link href="/jugador" className="btn btn-ghost btn-sm">
          Mis héroes
        </Link>
        <Link href="/tutorial" className="btn btn-ghost btn-sm">
          Tutorial
        </Link>
      </div>

      <Panel title="Avisos del navegador" icon="scroll-quill" className="mb-8">
        <PushOptIn vapidPublicKey={getVapidPublicKey()} />
      </Panel>

      <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
        <Panel title="Perfil" icon="hood" helpKey="cuenta_perfil" id="perfil">
          <div className="mb-4 flex items-center gap-3">
            {profile.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatar_url}
                alt=""
                width={64}
                height={64}
                className="border-2 border-black object-cover"
              />
            ) : (
              <span className="user-menu__mono" style={{ width: 64, height: 64, fontSize: "1.5rem" }}>
                {(profile.display_name.trim().charAt(0) || "?").toUpperCase()}
              </span>
            )}
            <div>
              <p className="font-heading text-gold-bright">{profile.display_name}</p>
              <p className="text-sm text-muted">{roleLabel[profile.role]}</p>
            </div>
          </div>
          <form action={updateProfile} className="flex flex-col gap-3">
            <input type="hidden" name="back" value="/cuenta" />
            <label className="field">
              <span>Nombre de jugador</span>
              <input className="input" name="display_name" defaultValue={profile.display_name} required maxLength={60} />
            </label>
            <label className="field">
              <span>Avatar (URL)</span>
              <input className="input" type="url" name="avatar_url" defaultValue={profile.avatar_url ?? ""} />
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
            {heroRows.length === 0 && <p className="text-sm text-muted">Aún no has forjado ningún héroe.</p>}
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
            {groups.length === 0 && <p className="text-sm text-muted">No perteneces a ninguna compañía.</p>}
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
            {leagues.length === 0 && <p className="text-sm text-muted">Ninguna liga aprobada todavía.</p>}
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
    </div>
  );
}
