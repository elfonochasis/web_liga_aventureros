import { readFileSync, writeFileSync } from "node:fs";
const path = "lib/export/hero-pdf.ts";
const raw = readFileSync(path, "utf8");
const next = raw.replace('${row.prepared ? " ★" : ""}', '${row.prepared ? " (preparado)" : ""}');
if (next === raw) throw new Error("star marker not found");
writeFileSync(path, next);
console.log("patched star");
