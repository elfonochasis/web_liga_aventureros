"use server";

/**
 * Acciones del Consejo: previsualizar e importar compendios Foundry.
 * Solo admin; el zip se baja en servidor desde la URL allowlisted.
 */
import { requireRole } from "@/lib/auth";
import { revalidatePath } from "@/lib/revalidate";
import { applyFoundryImport, previewFoundryImport, type FoundryImportReport, type FoundryPreview } from "@/lib/rules/foundry/import";

async function adminClient() {
  const { supabase } = await requireRole(["admin"], "/admin");
  return supabase;
}

export async function previewFoundryAction(): Promise<{ ok: true; preview: FoundryPreview } | { ok: false; error: string }> {
  try {
    const supabase = await adminClient();
    const preview = await previewFoundryImport(supabase);
    return { ok: true, preview };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "No se pudo previsualizar." };
  }
}

export async function applyFoundryAction(): Promise<{ ok: true; report: FoundryImportReport } | { ok: false; error: string }> {
  try {
    const supabase = await adminClient();
    const report = await applyFoundryImport(supabase);
    revalidatePath("/admin/reglas");
    revalidatePath("/admin/reglas/foundry");
    revalidatePath("/heroes");
    return { ok: true, report };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "No se pudo importar." };
  }
}
