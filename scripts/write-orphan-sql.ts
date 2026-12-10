import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const ids = readFileSync(resolve(".tmp/rules-seed/feature-ids.json"), "utf8");
const sql = `WITH seed AS (
  SELECT jsonb_array_elements_text($seedids$${ids}$seedids$::jsonb) AS id
)
UPDATE rule_features f
SET active = false, updated_at = now()
WHERE f.active = true
  AND NOT EXISTS (SELECT 1 FROM seed s WHERE s.id = f.id);`;
writeFileSync(resolve(".tmp/rules-seed/sql/065-deactivate-orphan-features.sql"), sql);
console.log("wrote", sql.length);
