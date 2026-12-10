"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { formBack, humanError, num, str, withMsg } from "@/lib/format";
import {
  allocateUniqueSlug,
  chroniclePublicPath,
  leaguePublicPath,
  regeneratePublicSlug,
} from "@/lib/slugs";
import type { Role } from "@/lib/types";
import { resolveGameSystem } from "@/lib/rules";
import { recordActivity } from "@/lib/social";
import { notifyUser, notifyUsers } from "@/lib/notifications";
import {
  assertNotPlayerWhenEnrollingAsDirector,
  PLAYER_LEAGUE_DIRECTOR_MSG,
} from "@/lib/groups/director-guard";

const ADMIN = "/admin";

async function admin() {
  return requireRole(["admin"], ADMIN);
}

function csvList(raw: string | null): string[] | null {
  if (!raw?.trim()) return null;
  const list = raw
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  return list.length ? list : null;
}

function leagueFields(fd: FormData) {
  const status = str(fd, "status");
  const format = str(fd, "format") === "oneshot" ? "oneshot" : "temporada";
  // Checkboxes múltiples o CSV legado.
  const methodRaw = fd.getAll("attr_methods").flatMap((v) =>
    typeof v === "string" ? v.split(",") : [],
  );
  const attr_methods = [...new Set(methodRaw.map((m) => m.trim()).filter((m) => m === "3d6" || m === "4d6"))];
  const starting = Math.max(1, Math.round(num(fd, "starting_level", 1)));
  const maxLevel = str(fd, "max_level") ? Math.round(num(fd, "max_level")) : null;
  return {
    name: str(fd, "name"),
    tagline: str(fd, "tagline"),
    description: str(fd, "description"),
    game_system: resolveGameSystem(str(fd, "game_system")),
    rules: str(fd, "rules"),
    hero_creation_guidelines: str(fd, "hero_creation_guidelines"),
    periodicity: str(fd, "periodicity"),
    prizes: str(fd, "prizes"),
    banner_url: str(fd, "banner_url"),
    starting_level: maxLevel != null ? Math.min(starting, maxLevel) : starting,
    max_level: maxLevel,
    starts_on: str(fd, "starts_on"),
    ends_on: str(fd, "ends_on"),
    status: (["borrador", "inscripcion", "en_curso", "finalizada"].includes(status ?? "") ? status : "borrador") as string,
    format,
    max_groups: str(fd, "max_groups") ? Math.round(num(fd, "max_groups")) : null,
    min_heroes_per_group: str(fd, "min_heroes_per_group") ? Math.round(num(fd, "min_heroes_per_group")) : null,
    max_heroes_per_group: str(fd, "max_heroes_per_group") ? Math.round(num(fd, "max_heroes_per_group")) : null,
    registration_closes_on: str(fd, "registration_closes_on"),
    allow_late_join: fd.get("allow_late_join") === "1" || fd.get("allow_late_join") === "on",
    require_validated_heroes: fd.get("require_validated_heroes") === "1" || fd.get("require_validated_heroes") === "on",
    allow_external_heroes: fd.get("allow_external_heroes") === "1" || fd.get("allow_external_heroes") === "on",
    allowed_class_ids: csvList(str(fd, "allowed_class_ids")),
    allowed_species_ids: csvList(str(fd, "allowed_species_ids")),
    allowed_alignments: csvList(str(fd, "allowed_alignments")),
    attr_methods: attr_methods.length ? attr_methods : ["3d6", "4d6"],
    equipment_mode: str(fd, "equipment_mode") === "packs" ? "packs" : "free",
    scoring_notes: str(fd, "scoring_notes"),
    points_per_enemy: num(fd, "points_per_enemy", 1),
    points_per_gold: num(fd, "points_per_gold", 0.01),
    points_per_xp: num(fd, "points_per_xp", 0.01),
    points_per_mission: num(fd, "points_per_mission", 10),
    death_penalty: num(fd, "death_penalty", 25),
    shop_enabled: fd.get("shop_enabled") === "1" || fd.get("shop_enabled") === "on",
    shop_buy_rate: num(fd, "shop_buy_rate", 1),
    shop_sell_rate: Math.min(num(fd, "shop_sell_rate", 0.5), num(fd, "shop_buy_rate", 1) * 0.99),
    shop_buy_variance_pct: num(fd, "shop_buy_variance_pct", 10),
    shop_sell_variance_pct: num(fd, "shop_sell_variance_pct", 10),
  };
}

// ---------------------------------------------------------------- Ligas

export async function createLeague(fd: FormData) {
  const { supabase, user } = await admin();
  const fields = leagueFields(fd);
  if (!fields.name) redirect(withMsg(`${ADMIN}/ligas`, "err", "La liga necesita un nombre."));
  const slug = await allocateUniqueSlug(
    supabase,
    "leagues",
    str(fd, "slug") || fields.name || "liga",
    { fallback: "liga" },
  );
  const { data, error } = await supabase.from("leagues").insert({ ...fields, slug, created_by: user.id }).select("id").single();
  if (error) redirect(withMsg(`${ADMIN}/ligas`, "err", humanError(error.message)));
  if (fields.status === "inscripcion" || fields.status === "en_curso") {
    await recordActivity(supabase, {
      kind: "league_opened",
      entity_type: "liga",
      entity_id: data.id,
      actor_id: user.id,
      title: fields.name!,
      summary: fields.tagline,
      url_path: `/ligas/${slug}`,
    });
    const { data: dirs } = await supabase.from("profiles").select("id").in("role", ["director", "jugador"]);
    await notifyUsers(
      supabase,
      (dirs ?? []).map((d) => d.id as string),
      {
        kind: "league_opened",
        title: `Liga abierta: ${fields.name}`,
        body: fields.tagline ?? "Hay una nueva convocatoria en la Marca.",
        href: `/ligas/${slug}`,
        refType: "league",
        refId: data.id,
      },
    );
  }
  revalidatePath("/", "layout");
  revalidatePath("/gestas");
  redirect(withMsg(`${ADMIN}/ligas/${data.id}`, "ok", "Liga creada. Añade ahora sus aventuras."));
}

export async function updateLeague(fd: FormData) {
  const { supabase } = await admin();
  const id = str(fd, "league_id")!;
  const back = `${ADMIN}/ligas/${id}`;
  const fields = leagueFields(fd);
  if (!fields.name) redirect(withMsg(back, "err", "La liga necesita un nombre."));
  const { data: prevLeague } = await supabase
    .from("leagues")
    .select("status, slug, name")
    .eq("id", id)
    .maybeSingle();
  // Slug manual del form solo si no hubo renombre; si cambia el nombre, se regenera.
  const renamed = !!prevLeague && fields.name !== prevLeague.name;
  const slug = renamed
    ? await regeneratePublicSlug(supabase, "leagues", id, fields.name!, {
        fallback: "liga",
        previousSlug: prevLeague?.slug,
      })
    : await allocateUniqueSlug(supabase, "leagues", str(fd, "slug") || fields.name || "liga", {
        excludeId: id,
        fallback: "liga",
      });
  const { error } = await supabase.from("leagues").update({ ...fields, slug }).eq("id", id);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  if (prevLeague?.slug && prevLeague.slug !== slug) {
    revalidatePath(leaguePublicPath(prevLeague.slug));
    revalidatePath(leaguePublicPath(slug));
  }
  const opened =
    (fields.status === "inscripcion" || fields.status === "en_curso") &&
    prevLeague?.status !== fields.status &&
    prevLeague?.status !== "inscripcion" &&
    prevLeague?.status !== "en_curso";
  if (opened) {
    await recordActivity(supabase, {
      kind: "league_opened",
      entity_type: "liga",
      entity_id: id,
      title: fields.name!,
      summary: fields.tagline,
      url_path: leaguePublicPath(slug),
    });
    const { data: dirs } = await supabase.from("profiles").select("id").in("role", ["director", "jugador"]);
    await notifyUsers(
      supabase,
      (dirs ?? []).map((d) => d.id as string),
      {
        kind: "league_opened",
        title: `Liga abierta: ${fields.name}`,
        body: fields.tagline ?? "La convocatoria ha cambiado de estado.",
        href: leaguePublicPath(slug),
        refType: "league",
        refId: id,
      },
    );
  }
  revalidatePath("/", "layout");
  revalidatePath("/gestas");
  redirect(withMsg(back, "ok", "Liga actualizada."));
}

export async function deleteLeague(fd: FormData) {
  const { supabase } = await admin();
  const id = str(fd, "league_id")!;
  if (str(fd, "confirm") !== "BORRAR") redirect(withMsg(`${ADMIN}/ligas/${id}`, "err", "Escribe BORRAR para confirmar."));
  const { error } = await supabase.from("leagues").delete().eq("id", id);
  if (error) redirect(withMsg(`${ADMIN}/ligas/${id}`, "err", humanError(error.message)));
  revalidatePath("/", "layout");
  redirect(withMsg(`${ADMIN}/ligas`, "ok", "La liga ha sido borrada de los anales."));
}

// ---------------------------------------------------------------- Aventuras

function adventureFields(fd: FormData) {
  const status = str(fd, "status");
  const tagsRaw = str(fd, "tags") || "";
  const tags = tagsRaw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const mapX = str(fd, "map_x");
  const mapY = str(fd, "map_y");
  return {
    title: str(fd, "title"),
    summary: str(fd, "summary"),
    description: str(fd, "description"),
    player_brief: str(fd, "player_brief"),
    briefing: str(fd, "briefing"),
    pdf_url: str(fd, "pdf_url"),
    status: (["borrador", "publicada", "archivada"].includes(status ?? "") ? status : "publicada") as string,
    difficulty: Math.min(5, Math.max(1, Math.round(num(fd, "difficulty", 2)))),
    recommended_level: str(fd, "recommended_level"),
    available_from: str(fd, "available_from"),
    available_until: str(fd, "available_until"),
    order_index: Math.round(num(fd, "order_index", 0)),
    map_x: mapX ? num(fd, "map_x") : null,
    map_y: mapY ? num(fd, "map_y") : null,
    map_label: str(fd, "map_label"),
    points_multiplier: num(fd, "points_multiplier", 1) || 1,
    estimated_sessions: str(fd, "estimated_sessions") ? Math.round(num(fd, "estimated_sessions")) : null,
    director_notes: str(fd, "director_notes"),
    tags,
  };
}

export async function saveAdventure(fd: FormData) {
  const { supabase } = await admin();
  const leagueId = str(fd, "league_id")!;
  const back = `${ADMIN}/ligas/${leagueId}#aventuras`;
  const advId = str(fd, "adventure_id");
  const fields = adventureFields(fd);
  if (!fields.title) redirect(withMsg(back, "err", "La aventura necesita un título."));

  let adventureId = advId;
  if (advId) {
    const { error } = await supabase.from("adventures").update(fields).eq("id", advId);
    if (error) redirect(withMsg(back, "err", humanError(error.message)));
  } else {
    const { data, error } = await supabase.from("adventures").insert({ ...fields, league_id: leagueId }).select("id").single();
    if (error || !data) redirect(withMsg(back, "err", humanError(error?.message ?? "No se pudo crear la aventura.")));
    adventureId = data.id;
  }

  const file = fd.get("pdf_file");
  if (file instanceof File && file.size > 0 && adventureId) {
    if (file.type !== "application/pdf") redirect(withMsg(back, "err", "El archivo de la aventura debe ser un PDF."));
    if (file.size > 20 * 1024 * 1024) redirect(withMsg(back, "err", "El PDF no puede superar 20 MB."));
    const path = `${leagueId}/${adventureId}.pdf`;
    const { error: upErr } = await supabase.storage.from("adventure-pdfs").upload(path, file, {
      contentType: "application/pdf",
      upsert: true,
    });
    if (upErr) redirect(withMsg(back, "err", humanError(upErr.message)));
    await supabase.from("adventures").update({ pdf_path: path }).eq("id", adventureId);
  }

  revalidatePath("/", "layout");
  redirect(withMsg(back, "ok", advId ? "Aventura actualizada." : "Nueva aventura publicada."));
}

export async function deleteAdventure(fd: FormData) {
  const { supabase } = await admin();
  const leagueId = str(fd, "league_id")!;
  const back = `${ADMIN}/ligas/${leagueId}#aventuras`;
  const adventureId = str(fd, "adventure_id")!;
  const { data: adv } = await supabase.from("adventures").select("pdf_path").eq("id", adventureId).maybeSingle();
  const { error } = await supabase.from("adventures").delete().eq("id", adventureId);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  if (adv?.pdf_path) await supabase.storage.from("adventure-pdfs").remove([adv.pdf_path]);
  revalidatePath("/", "layout");
  redirect(withMsg(back, "ok", "Aventura eliminada."));
}

/** Despacha una aventura a todas las compañías con inscripción aprobada en la liga. */
export async function dispatchAdventure(fd: FormData) {
  const { supabase, user } = await admin();
  const leagueId = str(fd, "league_id")!;
  const adventureId = str(fd, "adventure_id")!;
  const back = `${ADMIN}/ligas/${leagueId}#aventuras`;
  const notes = str(fd, "notes");
  const mode = str(fd, "variant_mode") === "manual" ? "manual" : "random";

  const selected = fd.getAll("group_ids").map(String).filter(Boolean);
  const { data: entries, error: e1 } = await supabase
    .from("league_entries")
    .select("group_id")
    .eq("league_id", leagueId)
    .eq("status", "aprobada");
  if (e1) redirect(withMsg(back, "err", humanError(e1.message)));
  const approved = (entries ?? []).map((e) => e.group_id as string);
  const groups = selected.length ? selected.filter((g) => approved.includes(g)) : approved;
  if (!groups.length) redirect(withMsg(back, "err", "Elige al menos una compañía admitida."));

  const { data: variantRows } = await supabase
    .from("adventure_variants")
    .select("id")
    .eq("adventure_id", adventureId)
    .eq("active", true)
    .order("sort_index");
  const activeVariants = (variantRows ?? []).map((v) => v.id as string);

  // Shuffle para modo al azar
  const shuffled = [...activeVariants];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }

  const rows = groups.map((group_id, i) => {
    let variant_id: string | null = null;
    if (activeVariants.length) {
      if (mode === "manual") {
        const picked = str(fd, `variant_for_${group_id}`);
        variant_id = picked && activeVariants.includes(picked) ? picked : activeVariants[i % activeVariants.length]!;
      } else {
        variant_id = shuffled[i % shuffled.length]!;
      }
    }
    return {
      adventure_id: adventureId,
      group_id,
      league_id: leagueId,
      status: "enviada",
      assigned_by: user.id,
      notes,
      variant_id,
    };
  });

  const { error } = await supabase.from("adventure_assignments").upsert(rows, { onConflict: "adventure_id,group_id" });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));

  await supabase.from("adventures").update({ status: "publicada" }).eq("id", adventureId);

  const [{ data: advMeta }, { data: groupRows }] = await Promise.all([
    supabase.from("adventures").select("title").eq("id", adventureId).maybeSingle(),
    supabase.from("groups").select("id, director_id, name").in("id", groups),
  ]);
  const title = advMeta?.title ?? "Misión";
  await notifyUsers(
    supabase,
    (groupRows ?? []).map((g) => g.director_id as string).filter(Boolean),
    {
      kind: "mission_dispatched",
      title: `Nueva misión: ${title}`,
      body: "El Consejo ha despachado una aventura a tu compañía.",
      href: "/director",
      refType: "adventure",
      refId: adventureId,
    },
  );

  revalidatePath("/director");
  revalidatePath("/jugador");
  revalidatePath("/", "layout");
  redirect(
    withMsg(
      back,
      "ok",
      `Misión despachada a ${groups.length} compañí${groups.length === 1 ? "a" : "as"}${activeVariants.length ? ` (${mode === "random" ? "variantes al azar" : "variantes manuales"})` : ""}.`,
    ),
  );
}

// ---------------------------------------------------------------- Inscripciones e informes

export async function decideEntry(fd: FormData) {
  const { supabase } = await admin();
  const entryId = str(fd, "entry_id")!;
  const decision = str(fd, "decision") === "aprobada" ? "aprobada" : "rechazada";
  const { data: entry } = await supabase
    .from("league_entries")
    .select("id, group_id, league_id, status")
    .eq("id", entryId)
    .maybeSingle();
  // Guardia explícita: sin fila no se toca karma ni update.
  if (!entry) redirect(withMsg(ADMIN, "err", "No se encontró esa inscripción."));
  if (entry.status !== "pendiente") {
    redirect(withMsg(ADMIN, "err", "Esa inscripción ya fue decidida."));
  }

  const { data: grp } = await supabase
    .from("groups")
    .select("director_id, name")
    .eq("id", entry.group_id)
    .maybeSingle();

  if (decision === "aprobada" && grp?.director_id) {
    try {
      await assertNotPlayerWhenEnrollingAsDirector(supabase, grp.director_id, entry.league_id);
    } catch (e) {
      redirect(
        withMsg(ADMIN, "err", humanError(e instanceof Error ? e.message : PLAYER_LEAGUE_DIRECTOR_MSG)),
      );
    }
  }

  const { error } = await supabase
    .from("league_entries")
    .update({ status: decision, decided_at: new Date().toISOString() })
    .eq("id", entry.id)
    .eq("status", "pendiente");
  if (error) redirect(withMsg(ADMIN, "err", humanError(error.message)));
  const { data: leagueMeta } = await supabase.from("leagues").select("name, slug").eq("id", entry.league_id).maybeSingle();
  const leagueName = leagueMeta?.name ?? "la liga";
  const href = leagueMeta?.slug ? `/ligas/${leagueMeta.slug}` : "/jugador";

  if (decision === "aprobada") {
    const { awardKarma, KARMA } = await import("@/lib/karma");
    if (grp?.director_id) {
      await awardKarma(supabase, grp.director_id, KARMA.league_join, "league_join", "league_entry", entry.id);
    }
    const { data: members } = await supabase.from("group_members").select("player_id").eq("group_id", entry.group_id);
    for (const mem of members ?? []) {
      if (mem.player_id === grp?.director_id) continue;
      await awardKarma(supabase, mem.player_id, KARMA.league_join, "league_join", "league_entry", entry.id);
    }
    await notifyUsers(
      supabase,
      [...(members ?? []).map((m) => m.player_id as string), grp?.director_id].filter(Boolean) as string[],
      {
        kind: "entry_approved",
        title: `Inscripción aceptada · ${leagueName}`,
        body: `${grp?.name ?? "Tu compañía"} ha sido admitida.`,
        href,
        refType: "league_entry",
        refId: entry.id,
      },
    );
  } else if (grp?.director_id) {
    await notifyUser(supabase, {
      userId: grp.director_id,
      kind: "entry_rejected",
      title: `Inscripción rechazada · ${leagueName}`,
      body: "El Consejo no ha admitido la solicitud.",
      href: grp ? `/director/grupos/${entry.group_id}` : "/director",
      refType: "league_entry",
      refId: entry.id,
    });
  }

  revalidatePath("/", "layout");
  redirect(withMsg(ADMIN, "ok", decision === "aprobada" ? "Compañía admitida en la liga." : "Inscripción rechazada."));
}

export async function setReportStatus(fd: FormData) {
  const { supabase } = await admin();
  const back = formBack(fd, `${ADMIN}/informes`);
  const status = str(fd, "status");
  const reportId = str(fd, "report_id")!;
  if (!["pendiente", "validado", "rechazado"].includes(status ?? "")) redirect(withMsg(back, "err", "Estado no válido."));

  const { data: report } = await supabase
    .from("mission_reports")
    .select("adventure_id, group_id, slug, summary, adventures(title), groups(name)")
    .eq("id", reportId)
    .maybeSingle();

  const { error } = await supabase
    .from("mission_reports")
    .update({ status, review_notes: str(fd, "review_notes") })
    .eq("id", reportId);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));

  // Despacho: reportada al validar; vuelve a jugada si se reabre o anula
  if (report) {
    await supabase
      .from("adventure_assignments")
      .update({ status: status === "validado" ? "reportada" : "jugada" })
      .eq("adventure_id", report.adventure_id)
      .eq("group_id", report.group_id);
  }

  if (report) {
    const advTitle =
      (report as { adventures?: { title?: string } | null }).adventures?.title ?? "Gesta";
    const groupName =
      (report as { groups?: { name?: string } | null }).groups?.name ?? "compañía";
    if (status === "validado") {
      const { gestaPublicPath } = await import("@/lib/slugs");
      await recordActivity(supabase, {
        kind: "report_validated",
        entity_type: "gesta",
        entity_id: reportId,
        title: advTitle,
        summary: report.summary?.slice(0, 240) || `Validada por ${groupName}`,
        url_path: report.slug ? gestaPublicPath(report.slug) : `/gestas/${reportId}`,
      });
      // Abrir edición post-misión a supervivientes del informe.
      const { data: survivors } = await supabase
        .from("report_results")
        .select("hero_id")
        .eq("report_id", reportId)
        .eq("died", false);
      const ids = (survivors ?? []).map((r) => r.hero_id as string).filter(Boolean);
      if (ids.length) {
        await supabase
          .from("heroes")
          .update({ validated: false, validated_by: null, validated_at: null })
          .in("id", ids)
          .neq("status", "caido");
      }
    }
    const { data: grp } = await supabase
      .from("groups")
      .select("director_id")
      .eq("id", report.group_id)
      .maybeSingle();
    if (grp?.director_id) {
      await notifyUser(supabase, {
        userId: grp.director_id,
        kind: status === "validado" ? "report_validated" : "report_reviewed",
        title:
          status === "validado"
            ? `Informe validado · ${advTitle}`
            : status === "rechazado"
              ? `Informe rechazado · ${advTitle}`
              : `Informe actualizado · ${advTitle}`,
        body: `Gesta de ${groupName}.`,
        href: `/director/informes/${reportId}`,
        refType: "report",
        refId: reportId,
      });
    }
  }

  revalidatePath("/", "layout");
  revalidatePath("/gestas");
  revalidatePath(ADMIN);
  revalidatePath("/director");
  redirect(
    withMsg(
      back,
      "ok",
      status === "rechazado"
        ? "Informe anulado: niveles, bajas y puntos de clasificación se han revertido."
        : "Estado del informe actualizado.",
    ),
  );
}

// ---------------------------------------------------------------- Usuarios

export async function setRole(fd: FormData) {
  const { supabase, user } = await admin();
  const back = formBack(fd, `${ADMIN}/usuarios`);
  const target = str(fd, "user_id")!;
  const role = str(fd, "role") as Role | null;
  if (!role || !["admin", "director", "jugador"].includes(role)) redirect(withMsg(back, "err", "Rango no válido."));
  if (target === user.id && role !== "admin") redirect(withMsg(back, "err", "No puedes renunciar a tu propio rango de Gran Maestre desde aquí."));
  const { error } = await supabase.from("profiles").update({ role }).eq("id", target);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath(back);
  redirect(withMsg(back, "ok", "Rango actualizado."));
}

export async function deleteGroup(fd: FormData) {
  const { supabase } = await admin();
  const { error } = await supabase.from("groups").delete().eq("id", str(fd, "group_id")!);
  if (error) redirect(withMsg(ADMIN, "err", humanError(error.message)));
  revalidatePath("/", "layout");
  redirect(withMsg(ADMIN, "ok", "Compañía disuelta."));
}

/** Aprueba o rechaza una solicitud de rango Director. */
export async function decideDirectorRequest(fd: FormData) {
  const { supabase, user } = await admin();
  const back = formBack(fd, `${ADMIN}/usuarios`);
  const requestId = str(fd, "request_id");
  const decision = str(fd, "decision") === "aprobada" ? "aprobada" : "rechazada";
  if (!requestId) redirect(withMsg(back, "err", "Falta la solicitud."));

  const { data: req, error: fetchErr } = await supabase
    .from("director_requests")
    .select("id, user_id, status")
    .eq("id", requestId)
    .single();
  if (fetchErr || !req) redirect(withMsg(back, "err", "No se encontró esa solicitud."));
  if (req.status !== "pendiente") redirect(withMsg(back, "err", "Esa solicitud ya fue decidida."));

  if (decision === "aprobada") {
    const { error: roleErr } = await supabase.from("profiles").update({ role: "director" }).eq("id", req.user_id);
    if (roleErr) redirect(withMsg(back, "err", humanError(roleErr.message)));
  }

  const { error } = await supabase
    .from("director_requests")
    .update({
      status: decision,
      decided_at: new Date().toISOString(),
      decided_by: user.id,
      decision_note: str(fd, "decision_note"),
    })
    .eq("id", requestId)
    .eq("status", "pendiente");
  if (error) redirect(withMsg(back, "err", humanError(error.message)));

  await notifyUser(supabase, {
    userId: req.user_id,
    kind: decision === "aprobada" ? "director_approved" : "director_rejected",
    title: decision === "aprobada" ? "Rango de Director otorgado" : "Solicitud de Director rechazada",
    body:
      decision === "aprobada"
        ? "Ya puedes fundar compañías desde la Mesa."
        : str(fd, "decision_note") || "El Consejo ha denegado la petición.",
    href: decision === "aprobada" ? "/director" : "/cuenta",
    refType: "director_request",
    refId: requestId,
  });

  revalidatePath(back);
  revalidatePath("/jugador");
  revalidatePath("/director");
  redirect(
    withMsg(
      back,
      "ok",
      decision === "aprobada"
        ? "Rango de Director otorgado. Ya puede fundar compañías."
        : "Solicitud de Director rechazada.",
    ),
  );
}

// ---------------------------------------------------------------- Crónicas

function chronicleFields(fd: FormData) {
  const published = !!fd.get("published");
  return {
    title: str(fd, "title"),
    excerpt: str(fd, "excerpt"),
    body: str(fd, "body") ?? "",
    cover_url: str(fd, "cover_url"),
    league_id: str(fd, "league_id"),
    published,
  };
}

export async function createChronicle(fd: FormData) {
  const { supabase, user } = await admin();
  const f = chronicleFields(fd);
  if (!f.title) redirect(withMsg(`${ADMIN}/cronicas`, "err", "La crónica necesita un título."));
  const slug = await allocateUniqueSlug(supabase, "chronicles", f.title, { fallback: "cronica" });
  const { data, error } = await supabase
    .from("chronicles")
    .insert({ ...f, slug, author_id: user.id, published_at: f.published ? new Date().toISOString() : null })
    .select("id")
    .single();
  if (error) redirect(withMsg(`${ADMIN}/cronicas`, "err", humanError(error.message)));
  if (f.published) {
    await recordActivity(supabase, {
      kind: "chronicle_published",
      entity_type: "cronica",
      entity_id: data.id,
      actor_id: user.id,
      title: f.title!,
      summary: f.excerpt,
      url_path: chroniclePublicPath(slug),
    });
  }
  revalidatePath("/", "layout");
  revalidatePath("/gestas");
  redirect(withMsg(`${ADMIN}/cronicas/${data.id}`, "ok", f.published ? "Crónica publicada." : "Borrador guardado."));
}

export async function updateChronicle(fd: FormData) {
  const { supabase } = await admin();
  const id = str(fd, "chronicle_id")!;
  const back = `${ADMIN}/cronicas/${id}`;
  const f = chronicleFields(fd);
  if (!f.title) redirect(withMsg(back, "err", "La crónica necesita un título."));
  const { data: prev } = await supabase
    .from("chronicles")
    .select("published_at, slug, title")
    .eq("id", id)
    .single();
  const wasPublished = !!prev?.published_at;
  const published_at = f.published ? prev?.published_at ?? new Date().toISOString() : null;
  const renamed = !!prev && f.title !== prev.title;
  const slug = renamed
    ? await regeneratePublicSlug(supabase, "chronicles", id, f.title!, {
        fallback: "cronica",
        previousSlug: prev?.slug,
      })
    : prev?.slug ?? (await allocateUniqueSlug(supabase, "chronicles", f.title!, { excludeId: id, fallback: "cronica" }));
  const { error } = await supabase.from("chronicles").update({ ...f, slug, published_at }).eq("id", id);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  if (prev?.slug && prev.slug !== slug) {
    revalidatePath(chroniclePublicPath(prev.slug));
    revalidatePath(chroniclePublicPath(slug));
  }
  if (f.published && !wasPublished) {
    await recordActivity(supabase, {
      kind: "chronicle_published",
      entity_type: "cronica",
      entity_id: id,
      title: f.title!,
      summary: f.excerpt,
      url_path: chroniclePublicPath(slug),
    });
  }
  revalidatePath("/", "layout");
  revalidatePath("/gestas");
  redirect(withMsg(back, "ok", "Crónica guardada."));
}

export async function deleteChronicle(fd: FormData) {
  const { supabase } = await admin();
  const { error } = await supabase.from("chronicles").delete().eq("id", str(fd, "chronicle_id")!);
  if (error) redirect(withMsg(`${ADMIN}/cronicas`, "err", humanError(error.message)));
  revalidatePath("/", "layout");
  redirect(withMsg(`${ADMIN}/cronicas`, "ok", "Crónica destruida."));
}
