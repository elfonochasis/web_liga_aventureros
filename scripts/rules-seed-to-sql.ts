/**
 * Convierte JSON de dump-rules-seed en SQL upsert por trozos.
 * Uso: npx tsx scripts/rules-seed-to-sql.ts .tmp/rules-seed
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";

const dir = resolve(process.cwd(), process.argv[2] || ".tmp/rules-seed");
const sqlDir = join(dir, "sql");
mkdirSync(sqlDir, { recursive: true });

type TableSpec = {
  table: string;
  columns: string[];
  chunk: number;
};

const specs: Record<string, TableSpec> = {
  classes: {
    table: "rule_classes",
    columns: ["id", "game_system", "name", "data", "active", "updated_at"],
    chunk: 50,
  },
  species: {
    table: "rule_species",
    columns: ["id", "game_system", "name", "data", "active", "updated_at"],
    chunk: 50,
  },
  features: {
    table: "rule_features",
    columns: ["id", "game_system", "name", "description", "source", "data", "active", "updated_at"],
    chunk: 40,
  },
  items: {
    table: "rule_items",
    columns: [
      "id",
      "game_system",
      "kind",
      "name",
      "cost",
      "damage",
      "ac",
      "ac_bonus",
      "ac_ame",
      "ve",
      "tags",
      "description",
      "game_icon",
      "data",
      "active",
      "updated_at",
      "image_url",
    ],
    chunk: 25,
  },
  spells: {
    table: "rule_spells",
    columns: [
      "id",
      "game_system",
      "name",
      "level",
      "lists",
      "range",
      "duration",
      "description",
      "game_icon",
      "data",
      "active",
      "updated_at",
      "image_url",
    ],
    chunk: 25,
  },
};

function sqlType(col: string): string {
  // tags/lists llegan como JSON arrays → jsonb y se castean a text[].
  if (col === "data" || col === "tags" || col === "lists") return "jsonb";
  if (col === "active") return "boolean";
  if (col === "updated_at") return "timestamptz";
  if (["cost", "ac", "ac_bonus", "ac_ame", "ve", "level"].includes(col)) return "numeric";
  return "text";
}

function selectExpr(col: string): string {
  if (col === "tags" || col === "lists") {
    return `CASE WHEN ${col} IS NULL THEN NULL ELSE ARRAY(SELECT jsonb_array_elements_text(${col})) END AS ${col}`;
  }
  return col;
}

function upsertSql(spec: TableSpec, rows: Record<string, unknown>[]): string {
  const cols = spec.columns.filter((c) => (c === "image_url" ? rows.some((r) => r.image_url != null) : true));
  const recordCols = cols.map((c) => `${c} ${sqlType(c)}`).join(", ");
  const selectCols = cols.map(selectExpr).join(", ");
  const updates = cols
    .filter((c) => c !== "id")
    .map((c) => `${c} = EXCLUDED.${c}`)
    .join(",\n  ");
  const payload = JSON.stringify(rows);
  // Evitar cierre accidental del dollar-quote.
  const tag = "seedjson";
  if (payload.includes(`$${tag}$`)) throw new Error("JSON contiene el tag dollar-quote");
  return `
INSERT INTO ${spec.table} (${cols.join(", ")})
SELECT ${selectCols}
FROM jsonb_to_recordset($${tag}$${payload}$${tag}$::jsonb)
AS x(${recordCols})
ON CONFLICT (id) DO UPDATE SET
  ${updates};
`.trim();
}

const files = readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "summary.json");
let n = 0;
const index: string[] = [];

for (const file of files) {
  const m = file.match(/^(aventuras|cronicas)-(classes|species|features|items|spells)\.json$/);
  if (!m) continue;
  const kind = m[2];
  const spec = specs[kind];
  const rows = JSON.parse(readFileSync(join(dir, file), "utf8")) as Record<string, unknown>[];
  for (let i = 0; i < rows.length; i += spec.chunk) {
    const chunk = rows.slice(i, i + spec.chunk);
    const name = `${String(++n).padStart(3, "0")}-${basename(file, ".json")}-${i}.sql`;
    writeFileSync(join(sqlDir, name), upsertSql(spec, chunk));
    index.push(name);
  }
}

writeFileSync(join(sqlDir, "index.json"), JSON.stringify(index, null, 2));
console.log(JSON.stringify({ sqlDir, files: index.length }, null, 2));
