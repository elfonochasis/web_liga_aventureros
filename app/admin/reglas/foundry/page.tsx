import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";
import { PageHeading, Panel } from "@/components/ui";
import { FoundryImportPanel } from "@/components/FoundryImportPanel";

export const metadata: Metadata = { title: "Importar Foundry · Reglas" };

/** La preview/import bajan el zip y suben iconos: margen alto para la Server Action. */
export const maxDuration = 300;

/** Consejo: importador de compendios jugables Foundry. */
export default async function AdminFoundryImportPage() {
  await requireRole(["admin"], "/admin");
  return (
    <div className="page-shell mx-auto max-w-6xl px-4 py-6">
      <AdminNav current="/admin/reglas" />
      <Link href="/admin/reglas" className="btn btn-ghost btn-sm mb-6">
        ← Catálogo
      </Link>
      <PageHeading
        title="Importar Foundry"
        subtitle="Compendios jugables de Aventuras y Crónicas. Los IDs pasan a ser los _id de Foundry."
        icon="stone-tablet"
      />
      <Panel title="Compendios jugables">
        <FoundryImportPanel />
      </Panel>
    </div>
  );
}
