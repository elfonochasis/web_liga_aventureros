"use server";

import { revalidatePath } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { formBack, humanError, num, safeHttpUrl, str, withMsg } from "@/lib/format";
import { assertHeroEligibleToValidate } from "@/lib/leagues/company-eligibility";
import { recordActivity } from "@/lib/social";
import { adminUserIds, notifyUser, notifyUsers } from "@/lib/notifications";
import type { Hero } from "@/lib/types";
import {
  allocateUniqueSlug,
  gestaPublicPath,
  groupPublicPath,
  heroPublicPath,
  regeneratePublicSlug,
} from "@/lib/slugs";
import {
  assertNotPlayerWhenEnrollingAsDirector,
  PLAYER_LEAGUE_DIRECTOR_MSG,
} from "@/lib/groups/director-guard";

const HOME = "/director";
const groupPath = (id: string) => `${HOME}/grupos/${id}`;
const reportPath = (id: string) => `${HOME}/informes/${id}`;

// ---------------------------------------------------------------- Grupos

function parseOnlineLocation(fd: FormData) {
  const isOnline =
    fd.get("is_online") === "on" || fd.get("is_online") === "true" || fd.get("is_online") === "1";
  // Mesa online: no se guarda ubicación presencial.
  if (isOnline) {
    return { is_online: true, region: null, province: null, city: null };
  }
  return {
    is_online: false,
    region: str(fd, "region"),
    province: str(fd, "province"),
    city: str(fd, "city"),
  };
}

export async function createGroup(fd: FormData) {
  const { supabase, user } = await requireRole(["director"], HOME);
  const name = str(fd, "name");
  if (!name) redirect(withMsg(HOME, "err", "La compañía necesita un nombre."));
  const location = parseOnlineLocation(fd);
  const slug = await allocateUniqueSlug(supabase, "groups", name, { fallback: "compania" });
  const { data, error } = await supabase
    .from("groups")
    .insert({
      name,
      slug,
      motto: str(fd, "motto"),
      description: str(fd, "description"),
      emblem_url: str(fd, "emblem_url"),
      ...location,
      director_id: user.id,
    })
    .select("id")
    .single();
  if (error) redirect(withMsg(HOME, "err", humanError(error.message)));
  revalidatePath(HOME);
  revalidatePath("/companias");
  redirect(withMsg(groupPath(data.id), "ok", `La compañía «${name}» ha sido fundada. Comparte el código de invitación con tus jugadores.`));
}

export async function updateGroup(fd: FormData) {
  const { supabase } = await requireRole(["director"], HOME);
  const id = str(fd, "group_id")!;
  const name = str(fd, "name");
  if (!name) redirect(withMsg(groupPath(id), "err", "El nombre no puede quedar vacío."));
  const location = parseOnlineLocation(fd);
  const { data: prev } = await supabase.from("groups").select("name, slug").eq("id", id).maybeSingle();
  const patch: Record<string, unknown> = {
    name,
    motto: str(fd, "motto"),
    description: str(fd, "description"),
    emblem_url: str(fd, "emblem_url"),
    ...location,
  };
  if (prev && name !== prev.name) {
    patch.slug = await regeneratePublicSlug(supabase, "groups", id, name, {
      fallback: "compania",
      previousSlug: prev.slug,
    });
  }
  const { error } = await supabase.from("groups").update(patch).eq("id", id);
  if (error) redirect(withMsg(groupPath(id), "err", humanError(error.message)));
  if (typeof patch.slug === "string" && prev?.slug) {
    revalidatePath(groupPublicPath(prev.slug));
    revalidatePath(groupPublicPath(patch.slug));
  }
  revalidatePath(groupPath(id));
  revalidatePath("/companias");
  redirect(withMsg(groupPath(id), "ok", "Estandarte actualizado."));
}

/** Abre el PDF de una misión despachada (variante primero, luego aventura). */
export async function openAdventurePdf(fd: FormData) {
  const { supabase, user } = await requireRole(["director"], HOME);
  const adventureId = str(fd, "adventure_id");
  if (!adventureId) redirect(withMsg(HOME, "err", "Falta la aventura."));

  const { data: groups } = await supabase.from("groups").select("id").eq("director_id", user.id);
  const gids = (groups ?? []).map((g) => g.id);
  if (!gids.length) redirect(withMsg(HOME, "err", "No diriges ninguna compañía."));

  const { data: assign } = await supabase
    .from("adventure_assignments")
    .select("id, variant_id, adventures(pdf_path, pdf_url), adventure_variants(pdf_path, pdf_url)")
    .eq("adventure_id", adventureId)
    .in("group_id", gids)
    .limit(1)
    .maybeSingle();

  if (!assign) redirect(withMsg(HOME, "err", "Esa misión no está despachada a tus compañías."));
  const variant = assign.adventure_variants as unknown as { pdf_path: string | null; pdf_url: string | null } | null;
  const adv = assign.adventures as unknown as { pdf_path: string | null; pdf_url: string | null } | null;
  const pdfUrl = variant?.pdf_url || adv?.pdf_url;
  const pdfPath = variant?.pdf_path || adv?.pdf_path;
  if (pdfUrl) {
    const safePdf = safeHttpUrl(pdfUrl);
    if (!safePdf) redirect(withMsg(HOME, "err", "El PDF de esta misión no tiene una URL válida."));
    redirect(safePdf);
  }
  if (!pdfPath) redirect(withMsg(HOME, "err", "Esta misión aún no tiene PDF adjunto."));

  const { data, error } = await supabase.storage.from("adventure-pdfs").createSignedUrl(pdfPath, 120);
  if (error || !data?.signedUrl) redirect(withMsg(HOME, "err", humanError(error?.message ?? "No se pudo abrir el PDF.")));
  redirect(data.signedUrl);
}

/** Marca una misión recibida como aceptada / jugada. */
export async function updateAssignmentStatus(fd: FormData) {
  const { supabase, user } = await requireRole(["director"], HOME);
  const id = str(fd, "assignment_id")!;
  const status = str(fd, "status");
  if (!status || !["aceptada", "jugada"].includes(status)) redirect(withMsg(HOME, "err", "Estado no válido."));
  const { data: groups } = await supabase.from("groups").select("id").eq("director_id", user.id);
  const gids = (groups ?? []).map((g) => g.id);
  const { error, count } = await supabase.from("adventure_assignments").update({ status }, { count: "exact" }).eq("id", id).in("group_id", gids);
  if (error) redirect(withMsg(HOME, "err", humanError(error.message)));
  if (!count) redirect(withMsg(HOME, "err", "Esa misión no está despachada a tus compañías."));
  revalidatePath(HOME);
  redirect(withMsg(HOME, "ok", "Estado de la misión actualizado."));
}

export async function regenerateInvite(fd: FormData) {
  const { supabase } = await requireRole(["director"], HOME);
  const id = str(fd, "group_id")!;
  const { error } = await supabase.rpc("regenerate_invite", { gid: id });
  if (error) redirect(withMsg(groupPath(id), "err", humanError(error.message)));
  redirect(withMsg(groupPath(id), "ok", "Nuevo código forjado. El anterior ya no abre la puerta."));
}

export async function removeMember(fd: FormData) {
  const { supabase } = await requireRole(["director"], HOME);
  const id = str(fd, "group_id")!;
  const player = str(fd, "player_id")!;
  const { error } = await supabase.from("group_members").delete().eq("group_id", id).eq("player_id", player);
  if (error) redirect(withMsg(groupPath(id), "err", humanError(error.message)));
  revalidatePath(groupPath(id));
  redirect(withMsg(groupPath(id), "ok", "El jugador ha sido expulsado de la compañía."));
}

export async function enrollLeague(fd: FormData) {
  const { supabase, user } = await requireRole(["director"], HOME);
  const id = str(fd, "group_id")!;
  const league = str(fd, "league_id");
  if (!league) redirect(withMsg(groupPath(id), "err", "Elige una liga."));
  try {
    await assertNotPlayerWhenEnrollingAsDirector(supabase, user.id, league);
  } catch (e) {
    redirect(
      withMsg(groupPath(id), "err", humanError(e instanceof Error ? e.message : PLAYER_LEAGUE_DIRECTOR_MSG)),
    );
  }
  const { error } = await supabase.from("league_entries").insert({ group_id: id, league_id: league });
  if (error) redirect(withMsg(groupPath(id), "err", humanError(error.message)));
  const [{ data: g }, { data: L }] = await Promise.all([
    supabase.from("groups").select("name").eq("id", id).maybeSingle(),
    supabase.from("leagues").select("name").eq("id", league).maybeSingle(),
  ]);
  await notifyUsers(supabase, await adminUserIds(supabase), {
    kind: "entry_pending",
    title: `Inscripción pendiente · ${L?.name ?? "liga"}`,
    body: `${g?.name ?? "Una compañía"} solicita plaza.`,
    href: "/admin",
    refType: "league",
    refId: league,
  });
  revalidatePath(groupPath(id));
  redirect(withMsg(groupPath(id), "ok", "Solicitud de inscripción enviada a la organización."));
}

export async function withdrawEntry(fd: FormData) {
  const { supabase } = await requireRole(["director"], HOME);
  const id = str(fd, "group_id")!;
  const { error } = await supabase.from("league_entries").delete().eq("id", str(fd, "entry_id")!);
  if (error) redirect(withMsg(groupPath(id), "err", humanError(error.message)));
  revalidatePath(groupPath(id));
  redirect(withMsg(groupPath(id), "ok", "Solicitud retirada."));
}

// ---------------------------------------------------------------- Héroes

export async function validateHero(fd: FormData) {
  const { supabase } = await requireRole(["director"], HOME);
  const back = formBack(fd, HOME);
  const heroId = str(fd, "hero_id")!;
  const { data: heroRow } = await supabase
    .from("heroes")
    .select("id, class, ancestry, alignment, level, game_system, sheet, status, group_id")
    .eq("id", heroId)
    .maybeSingle();
  if (!heroRow) redirect(withMsg(back, "err", "Héroe no encontrado."));
  const hero = heroRow as Pick<
    Hero,
    "id" | "class" | "ancestry" | "alignment" | "level" | "game_system" | "sheet" | "status" | "group_id"
  >;
  const gate = await assertHeroEligibleToValidate(supabase, hero);
  if (!gate.ok) redirect(withMsg(back, "err", gate.reason));

  const { data: ownerRow } = await supabase.from("heroes").select("owner_id, name").eq("id", heroId).maybeSingle();
  const { error } = await supabase.from("heroes").update({ validated: true }).eq("id", heroId);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  if (ownerRow?.owner_id) {
    await notifyUser(supabase, {
      userId: ownerRow.owner_id,
      kind: "hero_validated",
      title: `Héroe validado · ${ownerRow.name ?? "Tu personaje"}`,
      body: "Tu Director ha sellado la hoja. Ya puede partir de misión.",
      href: `/jugador/heroes/${heroId}`,
      refType: "hero",
      refId: heroId,
    });
  }
  revalidatePath(back);
  redirect(withMsg(back, "ok", "Héroe validado: ya puede partir de misión."));
}

export async function unlinkHero(fd: FormData) {
  const { supabase } = await requireRole(["director"], HOME);
  const back = formBack(fd, HOME);
  const { error } = await supabase.from("heroes").update({ group_id: null, validated: false }).eq("id", str(fd, "hero_id")!);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath(back);
  redirect(withMsg(back, "ok", "El héroe ha sido apartado de la compañía y devuelto a su jugador."));
}

/** Abre la edición de un héroe validado (jugador puede cambiar ficha/equipo). */
export async function openHeroEdit(fd: FormData) {
  const { supabase } = await requireRole(["director"], HOME);
  const back = formBack(fd, HOME);
  const heroId = str(fd, "hero_id")!;
  const { data: hero } = await supabase
    .from("heroes")
    .select("id, name, owner_id, validated, status")
    .eq("id", heroId)
    .maybeSingle();
  if (!hero) redirect(withMsg(back, "err", "Héroe no encontrado."));
  if (!hero.validated) redirect(withMsg(back, "ok", "La hoja ya estaba abierta a edición."));
  const { error } = await supabase
    .from("heroes")
    .update({ validated: false, validated_by: null, validated_at: null })
    .eq("id", heroId);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  if (hero.owner_id) {
    await notifyUser(supabase, {
      userId: hero.owner_id,
      kind: "hero_edit_opened",
      title: `Edición abierta · ${hero.name}`,
      body: "Tu Director ha abierto la hoja. Ajusta ficha o equipo y vuelve a pedir validación antes de la siguiente misión.",
      href: `/jugador/heroes/${heroId}`,
      refType: "hero",
      refId: heroId,
    });
  }
  revalidatePath(back);
  redirect(withMsg(back, "ok", "Edición abierta: el jugador puede modificar la hoja."));
}

export async function directorEditHero(fd: FormData) {
  const { supabase } = await requireRole(["director"], HOME);
  const back = formBack(fd, HOME);
  const status = str(fd, "status");
  const patch: Record<string, unknown> = { level: Math.max(0, Math.round(num(fd, "level", 1))) };
  if (status === "activo" || status === "retirado" || status === "caido") patch.status = status;
  if (status === "caido") patch.death_cause = str(fd, "death_cause");
  if (status === "activo") Object.assign(patch, { died_at: null, death_cause: null, retired_at: null });
  const { error } = await supabase.from("heroes").update(patch).eq("id", str(fd, "hero_id")!);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath(back);
  revalidatePath("/cementerio");
  redirect(withMsg(back, "ok", "Hoja del héroe corregida."));
}

// ---------------------------------------------------------------- Informes de misión

export async function createReport(fd: FormData) {
  const { supabase, user } = await requireRole(["director"], HOME);
  const gid = str(fd, "group_id")!;
  const adventureId = str(fd, "adventure_id");
  if (!adventureId) redirect(withMsg(groupPath(gid), "err", "Elige la aventura jugada."));
  const { data: adv } = await supabase.from("adventures").select("league_id, title").eq("id", adventureId).single();
  if (!adv) redirect(withMsg(groupPath(gid), "err", "Esa aventura no existe."));
  const playedOn = str(fd, "played_on") ?? new Date().toISOString().slice(0, 10);
  const slug = await allocateUniqueSlug(
    supabase,
    "mission_reports",
    `${adv.title ?? "gesta"}-${playedOn}`,
    { fallback: "gesta" },
  );
  const { data, error } = await supabase
    .from("mission_reports")
    .insert({
      group_id: gid,
      adventure_id: adventureId,
      league_id: adv.league_id,
      submitted_by: user.id,
      played_on: playedOn,
      summary: str(fd, "summary"),
      slug,
    })
    .select("id")
    .single();
  if (error) redirect(withMsg(groupPath(gid), "err", humanError(error.message)));
  const { data: g } = await supabase.from("groups").select("name").eq("id", gid).maybeSingle();
  await notifyUsers(supabase, await adminUserIds(supabase), {
    kind: "report_pending",
    title: `Informe abierto · ${g?.name ?? "compañía"}`,
    body: "Hay un informe de misión pendiente de revisión.",
    href: "/admin/informes",
    refType: "report",
    refId: data.id,
  });
  redirect(withMsg(reportPath(data.id), "ok", "Informe abierto. Anota ahora los resultados de cada héroe."));
}

export async function saveReport(fd: FormData) {
  const { supabase } = await requireRole(["director"], HOME);
  const rid = str(fd, "report_id")!;
  const back = reportPath(rid);
  const intent = str(fd, "intent");

  const playedOn = str(fd, "played_on");
  const { data: prevReport } = await supabase
    .from("mission_reports")
    .select("slug, played_on, adventures(title)")
    .eq("id", rid)
    .maybeSingle();
  const reportPatch: Record<string, unknown> = {
    summary: str(fd, "summary"),
    played_on: playedOn ?? undefined,
  };
  if (prevReport && playedOn && playedOn !== prevReport.played_on) {
    const advTitle =
      (prevReport as { adventures?: { title?: string } | null }).adventures?.title ?? "gesta";
    reportPatch.slug = await regeneratePublicSlug(
      supabase,
      "mission_reports",
      rid,
      `${advTitle}-${playedOn}`,
      { fallback: "gesta", previousSlug: prevReport.slug },
    );
  }
  const { error: e1 } = await supabase.from("mission_reports").update(reportPatch).eq("id", rid);
  if (e1) redirect(withMsg(back, "err", humanError(e1.message)));
  if (typeof reportPatch.slug === "string" && prevReport?.slug) {
    revalidatePath(gestaPublicPath(prevReport.slug));
    revalidatePath(gestaPublicPath(reportPatch.slug));
  }

  const heroIds = fd.getAll("hero_ids").map(String);
  const upserts = [];
  const removed: string[] = [];
  for (const hid of heroIds) {
    if (fd.get(`p_${hid}`)) {
      const died = !!fd.get(`d_${hid}`);
      const levelAfter = str(fd, `l_${hid}`);
      upserts.push({
        report_id: rid,
        hero_id: hid,
        enemies_defeated: Math.max(0, Math.round(num(fd, `e_${hid}`))),
        treasure_gold: Math.max(0, num(fd, `g_${hid}`)),
        xp_gained: Math.max(0, Math.round(num(fd, `x_${hid}`))),
        level_after: levelAfter ? Math.max(0, Math.round(Number(levelAfter))) : null,
        died,
        death_cause: died ? str(fd, `dc_${hid}`) : null,
        notable_deed: str(fd, `n_${hid}`),
      });
    } else {
      removed.push(hid);
    }
  }
  if (upserts.length) {
    const { error } = await supabase.from("report_results").upsert(upserts, { onConflict: "report_id,hero_id" });
    if (error) redirect(withMsg(back, "err", humanError(error.message)));
  }
  if (removed.length) {
    const { error } = await supabase.from("report_results").delete().eq("report_id", rid).in("hero_id", removed);
    if (error) redirect(withMsg(back, "err", humanError(error.message)));
  }

  if (intent === "validate") {
    if (!upserts.length) redirect(withMsg(back, "err", "Un informe necesita al menos un héroe participante."));
    const { data: report, error: loadErr } = await supabase
      .from("mission_reports")
      .select("adventure_id, group_id, slug, summary, adventures(title), groups(name)")
      .eq("id", rid)
      .single();
    if (loadErr || !report) redirect(withMsg(back, "err", humanError(loadErr?.message ?? "Informe no encontrado.")));

    const { error } = await supabase.from("mission_reports").update({ status: "validado" }).eq("id", rid);
    if (error) redirect(withMsg(back, "err", humanError(error.message)));

    // Solo al validar: cierra el despacho en bandejas (borradores siguen visibles)
    await supabase
      .from("adventure_assignments")
      .update({ status: "reportada" })
      .eq("adventure_id", report.adventure_id)
      .eq("group_id", report.group_id);

    const advTitle =
      (report as { adventures?: { title?: string } | null }).adventures?.title ?? "Gesta";
    const groupName =
      (report as { groups?: { name?: string } | null }).groups?.name ?? "compañía";
    const reportSlug =
      (report as { slug?: string }).slug ??
      (
        await supabase.from("mission_reports").select("slug").eq("id", rid).maybeSingle()
      ).data?.slug;
    await recordActivity(supabase, {
      kind: "report_validated",
      entity_type: "gesta",
      entity_id: rid,
      title: advTitle,
      summary: report.summary?.slice(0, 240) || `Validada por ${groupName}`,
      url_path: reportSlug ? gestaPublicPath(reportSlug) : `/gestas/${rid}`,
    });

    // PX/oro/nivel/muerte los aplica el trigger apply_validated_report.
    // Aquí solo se reabre la hoja de los supervivientes y se avisa al dueño.
    for (const u of upserts) {
      const { data: hero } = await supabase
        .from("heroes")
        .select("id, status, owner_id, name")
        .eq("id", u.hero_id)
        .maybeSingle();
      if (!hero || u.died || hero.status === "caido") continue;
      const { error: heroErr } = await supabase
        .from("heroes")
        .update({ validated: false, validated_by: null, validated_at: null })
        .eq("id", u.hero_id);
      if (heroErr) redirect(withMsg(back, "err", humanError(heroErr.message)));
      if (hero.owner_id) {
        await notifyUser(supabase, {
          userId: hero.owner_id,
          kind: "hero_post_mission",
          title: `Tras la misión · ${hero.name}`,
          body: "La gesta está sellada: puedes ajustar equipo, oro o nivel. Tu Director deberá volver a validar la hoja.",
          href: `/jugador/heroes/${u.hero_id}`,
          refType: "hero",
          refId: u.hero_id,
        });
      }
    }

    // Caídos en esta gesta → muro
    const { data: dead } = await supabase
      .from("report_results")
      .select("hero_id, heroes(id, slug, name)")
      .eq("report_id", rid)
      .eq("died", true);
    for (const row of dead ?? []) {
      const h = (row as unknown as { heroes?: { id: string; slug: string; name: string } | null }).heroes;
      if (!h) continue;
      await recordActivity(supabase, {
        kind: "hero_fallen",
        entity_type: "hero",
        entity_id: h.id,
        title: `${h.name} ha caído`,
        summary: `En la gesta «${advTitle}»`,
        url_path: heroPublicPath(h.slug),
      });
    }

    revalidatePath("/", "layout");
    revalidatePath("/gestas");
    revalidatePath(HOME);
    revalidatePath("/admin");
    redirect(withMsg(back, "ok", "Informe validado. Las gestas ya figuran en la clasificación y los caídos descansan en el cementerio."));
  }
  revalidatePath(back);
  redirect(withMsg(back, "ok", "Borrador del informe guardado."));
}

export async function deleteReport(fd: FormData) {
  const { supabase } = await requireRole(["director"], HOME);
  const rid = str(fd, "report_id")!;
  const gid = str(fd, "group_id")!;
  const { error } = await supabase.from("mission_reports").delete().eq("id", rid).eq("status", "pendiente");
  if (error) redirect(withMsg(reportPath(rid), "err", humanError(error.message)));
  revalidatePath(groupPath(gid));
  redirect(withMsg(groupPath(gid), "ok", "Informe descartado."));
}

/** Feedback del director a la organización tras una gesta validada. */
export async function submitMissionFeedback(fd: FormData) {
  const { supabase, user } = await requireRole(["director"], HOME);
  const rid = str(fd, "report_id")!;
  const back = reportPath(rid);
  const ratingRaw = Math.round(num(fd, "rating", 0));
  if (ratingRaw < 1 || ratingRaw > 5) redirect(withMsg(back, "err", "Elige una valoración del 1 al 5."));
  const rating = ratingRaw;
  const difficulty_felt = str(fd, "difficulty_felt")
    ? Math.min(5, Math.max(1, Math.round(num(fd, "difficulty_felt"))))
    : null;
  const duration_hours = str(fd, "duration_hours") ? num(fd, "duration_hours") : null;
  const body = str(fd, "body");

  const { data: report } = await supabase
    .from("mission_reports")
    .select("id, status, group_id, league_id, adventure_id")
    .eq("id", rid)
    .eq("status", "validado")
    .maybeSingle();
  if (!report) redirect(withMsg(back, "err", "Solo puedes valorar informes ya validados."));

  const { data: group } = await supabase.from("groups").select("director_id").eq("id", report.group_id).maybeSingle();
  if (group?.director_id !== user.id) {
    redirect(withMsg(back, "err", "Solo el Director de esa compañía puede valorar esta gesta."));
  }

  const { error } = await supabase.from("mission_feedback").upsert(
    {
      report_id: rid,
      group_id: report.group_id,
      league_id: report.league_id,
      adventure_id: report.adventure_id,
      author_id: user.id,
      role: "director",
      rating,
      difficulty_felt,
      duration_hours,
      body,
    },
    { onConflict: "report_id,author_id" },
  );
  if (error) redirect(withMsg(back, "err", humanError(error.message)));

  const { awardKarma, KARMA } = await import("@/lib/karma");
  await awardKarma(supabase, user.id, KARMA.mission_feedback, "mission_feedback", "report", rid);

  revalidatePath(back);
  revalidatePath(`/admin/ligas/${report.league_id}/stats`);
  redirect(withMsg(back, "ok", "Valoración enviada a la organización."));
}
