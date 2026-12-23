from pathlib import Path

p = Path("app/globals.css")
t = p.read_text(encoding="utf-8")
old = '  .hero-slot__open[draggable="true"] { cursor: grab; }'
new = '  .hero-slot__open[draggable="true"] { cursor: grab; touch-action: none; }'
if old not in t:
    raise SystemExit("css marker missing")
p.write_text(t.replace(old, new, 1), encoding="utf-8")
print("css ok")
