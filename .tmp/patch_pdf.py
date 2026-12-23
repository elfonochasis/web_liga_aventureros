from pathlib import Path

root = Path(".")

# format.ts helper
p = root / "lib/format.ts"
t = p.read_text(encoding="utf-8")
helper = '''
/** Solo URLs http(s) absolutas; bloquea javascript: y similares. */
export function safeHttpUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.protocol === "https:" || u.protocol === "http:") return url;
  } catch {
    return null;
  }
  return null;
}
'''
if "export function safeHttpUrl" not in t:
    t = t.replace(
        "/** Lee `back` de un FormData y lo sanitiza; si falta o es inválido, usa fallback. */",
        helper + "\n/** Lee `back` de un FormData y lo sanitiza; si falta o es inválido, usa fallback. */",
        1,
    )
    p.write_text(t, encoding="utf-8")
    print("format.ts helper added")
else:
    print("format.ts helper already present")

# director openAdventurePdf
p = root / "app/director/actions.ts"
t = p.read_text(encoding="utf-8")
if "safeHttpUrl" not in t:
    t = t.replace(
        'import { formBack, humanError, num, str, withMsg } from "@/lib/format";',
        'import { formBack, humanError, num, safeHttpUrl, str, withMsg } from "@/lib/format";',
        1,
    )
    # fallback if import line differs
    if "safeHttpUrl" not in t.split("from \"@/lib/format\"")[0] and 'from "@/lib/format"' in t:
        t = t.replace('from "@/lib/format"', 'safeHttpUrl, from "@/lib/format"', 1)
        t = t.replace("safeHttpUrl, from", "from")  # undo botch if needed
old = '''  if (pdfUrl) {
    try {
      const u = new URL(pdfUrl);
      if (u.protocol !== "https:" && u.protocol !== "http:") {
        redirect(withMsg(HOME, "err", "El PDF de esta misión no tiene una URL válida."));
      }
    } catch {
      redirect(withMsg(HOME, "err", "El PDF de esta misión no tiene una URL válida."));
    }
    redirect(pdfUrl);
  }'''
new = '''  if (pdfUrl) {
    const safePdf = safeHttpUrl(pdfUrl);
    if (!safePdf) redirect(withMsg(HOME, "err", "El PDF de esta misión no tiene una URL válida."));
    redirect(safePdf);
  }'''
if old not in t:
    raise SystemExit("director pdf block missing")
# ensure import
if "safeHttpUrl" not in t:
    import_line = [ln for ln in t.splitlines() if 'from "@/lib/format"' in ln][0]
    if "safeHttpUrl" not in import_line:
        t = t.replace(import_line, import_line.replace("{ ", "{ safeHttpUrl, ", 1), 1)
t = t.replace(old, new, 1)
p.write_text(t, encoding="utf-8")
print("director pdf patched")

# league pdf action
p = root / "app/ligas/[slug]/aventuras/actions.ts"
t = p.read_text(encoding="utf-8")
t = t.replace(
    'import { humanError, str, withMsg } from "@/lib/format";',
    'import { humanError, safeHttpUrl, str, withMsg } from "@/lib/format";',
    1,
)
old = '  if (adv.pdf_url) redirect(adv.pdf_url);'
new = '''  if (adv.pdf_url) {
    const safePdf = safeHttpUrl(adv.pdf_url);
    if (!safePdf) redirect(withMsg(back, "err", "El PDF de esta misión no tiene una URL válida."));
    redirect(safePdf);
  }'''
if old not in t:
    raise SystemExit("league pdf redirect missing")
t = t.replace(old, new, 1)
p.write_text(t, encoding="utf-8")
print("league pdf patched")

# admin saveAdventure
p = root / "app/admin/actions.ts"
t = p.read_text(encoding="utf-8")
t = t.replace(
    'import { formBack, humanError, num, str, withMsg } from "@/lib/format";',
    'import { formBack, humanError, num, safeHttpUrl, str, withMsg } from "@/lib/format";',
    1,
)
old = '''  const fields = adventureFields(fd);
  if (!fields.title) redirect(withMsg(back, "err", "La aventura necesita un título."));
'''
new = '''  const fields = adventureFields(fd);
  if (!fields.title) redirect(withMsg(back, "err", "La aventura necesita un título."));
  if (fields.pdf_url && !safeHttpUrl(fields.pdf_url)) redirect(withMsg(back, "err", "La URL del PDF debe ser http o https."));
'''
if old not in t:
    raise SystemExit("saveAdventure title check missing")
t = t.replace(old, new, 1)
p.write_text(t, encoding="utf-8")
print("admin adventure patched")

# variants save
p = root / "app/admin/ligas/[id]/variants/actions.ts"
t = p.read_text(encoding="utf-8")
t = t.replace(
    'import { humanError, num, str, withMsg } from "@/lib/format";',
    'import { humanError, num, safeHttpUrl, str, withMsg } from "@/lib/format";',
    1,
)
old = '''  if (!name) redirect(withMsg(back, "err", "La variante necesita un nombre."));

  const row = {'''
new = '''  if (!name) redirect(withMsg(back, "err", "La variante necesita un nombre."));
  const pdfUrl = str(fd, "pdf_url");
  if (pdfUrl && !safeHttpUrl(pdfUrl)) redirect(withMsg(back, "err", "La URL del PDF debe ser http o https."));

  const row = {'''
if old not in t:
    raise SystemExit("variant name check missing")
t = t.replace(old, new, 1)
t = t.replace("    pdf_url: str(fd, \"pdf_url\"),", "    pdf_url: pdfUrl,", 1)
p.write_text(t, encoding="utf-8")
print("variants patched")
