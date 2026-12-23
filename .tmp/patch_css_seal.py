from pathlib import Path
p = Path("app/globals.css")
t = p.read_text(encoding="utf-8")
old = "  .stat-line dd { color: #f2ede2; text-align: right; background: #0b0908; box-shadow: inset 2px 2px 0 #000, inset -2px -2px 0 #3a3229; padding: .15rem .55rem; min-width: 4.5rem; max-width: min(100%, 22rem); overflow-wrap: anywhere; }"
new = old + "\n  /* El sello ya trae su propio fondo: el chip de stat-line lo recortaba. */\n  .stat-line dd:has(.system-seal) { background: transparent; box-shadow: none; padding: 0; min-width: 0; }"
if old not in t:
    raise SystemExit("stat-line dd rule missing")
if "dd:has(.system-seal)" not in t:
    t = t.replace(old, new, 1)
    p.write_text(t, encoding="utf-8")
    print("css patched")
else:
    print("already patched")
