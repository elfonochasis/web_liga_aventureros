import { register } from "node:module";
import { pathToFileURL } from "node:url";

register(
  "data:text/javascript," +
    encodeURIComponent(`
      import { existsSync } from "node:fs";
      import { dirname, join } from "node:path";
      import { fileURLToPath, pathToFileURL } from "node:url";
      const root = ${JSON.stringify(process.cwd())};
      export async function resolve(specifier, context, next) {
        let spec = specifier;
        if (spec.startsWith("@/")) spec = pathToFileURL(join(root, spec.slice(2))).href;
        try { return await next(spec, context); }
        catch (err) {
          if (spec.startsWith("file:") || spec.startsWith(".") || spec.startsWith("/")) {
            const base = spec.startsWith("file:") ? fileURLToPath(spec) : join(dirname(fileURLToPath(context.parentURL)), spec);
            for (const ext of [".ts", ".tsx", ".js", "/index.ts"]) {
              if (existsSync(base + ext)) return next(pathToFileURL(base + ext).href, context);
            }
          }
          throw err;
        }
      }
      export async function load(url, context, next) {
        if (url.endsWith(".json")) return next(url, { ...context, importAttributes: { type: "json" } });
        return next(url, context);
      }
    `),
  pathToFileURL("./"),
);

const { cronicasBundle } = await import("../lib/rules/cronicas.ts").catch(() => import("../lib/rules/index.ts"));
const bundle = cronicasBundle ?? (await import("../lib/rules/index.ts")).cronicasBundle;
console.log(
  JSON.stringify(
    {
      armor: bundle.catalogs.armor.slice(0, 12).map((a) => ({
        id: a.id,
        name: a.name,
        acBonus: a.acBonus,
        maxDex: a.maxDex,
        enc: a.encumbrance,
      })),
      heavy: bundle.catalogs.gear
        .filter((g) => (g.encumbrance ?? 0) >= 8)
        .slice(0, 8)
        .map((g) => ({ id: g.id, name: g.name, enc: g.encumbrance })),
    },
    null,
    2,
  ),
);
