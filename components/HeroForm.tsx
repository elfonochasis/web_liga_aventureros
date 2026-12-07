import type { Hero } from "@/lib/types";

/** Campos comunes del formulario de héroe (crear / editar). */
export function HeroFormFields({ hero, groups }: { hero?: Partial<Hero>; groups: { id: string; name: string }[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <label className="field md:col-span-2">
        <span>Nombre</span>
        <input className="input" name="name" required maxLength={80} defaultValue={hero?.name ?? ""} />
      </label>
      <label className="field">
        <span>Linaje / Raza</span>
        <input className="input" name="ancestry" maxLength={60} defaultValue={hero?.ancestry ?? ""} placeholder="Humano, Elfo, Enano, Halfling…" />
      </label>
      <label className="field">
        <span>Clase</span>
        <input className="input" name="class" maxLength={60} defaultValue={hero?.class ?? ""} placeholder="Guerrero, Clérigo, Mago, Ladrón…" />
      </label>
      <label className="field">
        <span>Alineamiento</span>
        <input className="input" name="alignment" maxLength={40} defaultValue={hero?.alignment ?? ""} placeholder="Legal, Neutral, Caótico" />
      </label>
      <label className="field">
        <span>Compañía</span>
        <select className="input" name="group_id" defaultValue={hero?.group_id ?? ""}>
          <option value="">— Errante (sin compañía) —</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
        </select>
        <small>Solo aparecen las compañías a las que perteneces.</small>
      </label>
      <label className="field md:col-span-2">
        <span>URL del retrato</span>
        <input className="input" type="url" name="portrait_url" defaultValue={hero?.portrait_url ?? ""} placeholder="https://…" />
      </label>
      <label className="field md:col-span-2">
        <span>Trasfondo</span>
        <textarea className="input" name="backstory" rows={5} defaultValue={hero?.backstory ?? ""} placeholder="¿De dónde viene? ¿Qué busca? ¿A quién juró venganza?" />
      </label>
    </div>
  );
}
