from pathlib import Path
p = Path("app/globals.css")
t = p.read_text(encoding="utf-8")
old = "  .hero-banner { position: relative; overflow: hidden; }"
new = "  /* overflow visible: el menú Compartir nace dentro del banner y no debe recortarse. */\n  .hero-banner { position: relative; overflow: visible; }"
if old not in t:
    raise SystemExit("hero-banner rule missing")
p.write_text(t.replace(old, new, 1), encoding="utf-8")
print("banner overflow patched")
