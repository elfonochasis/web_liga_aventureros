import type { Chronicle, League } from "@/lib/types";
import { RichEditor } from "@/components/RichEditor";

export function ChronicleFormFields({ c, leagues }: { c?: Partial<Chronicle>; leagues: Pick<League, "id" | "name">[] }) {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <label className="field md:col-span-2"><span>Título</span><input className="input" name="title" required defaultValue={c?.title ?? ""} /></label>
      <label className="field">
        <span>Liga relacionada</span>
        <select className="input" name="league_id" defaultValue={c?.league_id ?? ""}>
          <option value="">— General —</option>
          {leagues.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </label>
      <label className="field"><span>Imagen de portada (URL)</span><input className="input" type="url" name="cover_url" defaultValue={c?.cover_url ?? ""} /></label>
      <label className="field md:col-span-2"><span>Entradilla</span><input className="input" name="excerpt" defaultValue={c?.excerpt ?? ""} /></label>
      <label className="field md:col-span-2">
        <span>Texto</span>
        <RichEditor name="body" defaultValue={c?.body ?? ""} placeholder="La crónica, con formato…" />
        <small>Editor enriquecido: títulos, listas, enlaces, tablas y @menciones. El texto antiguo en markdown sigue mostrándose bien.</small>
      </label>
      <label className="flex items-center gap-2 font-heading text-sm text-gold">
        <input type="checkbox" className="check" name="published" defaultChecked={c?.published ?? false} /> Publicada
      </label>
    </div>
  );
}
