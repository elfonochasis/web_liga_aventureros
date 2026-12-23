from pathlib import Path

p = Path("app/globals.css")
t = p.read_text(encoding="utf-8")
old = """  .rule-card--feature .rule-card__body {
    border-left: 3px solid var(--color-gold-dark, #6b5328);
  }"""
new = """  .rule-card--feature .rule-card__body {
    border-left: 3px solid var(--color-gold-dark, #6b5328);
  }
  .rule-card__icon {
    width: 2rem; height: 2rem; object-fit: contain; flex-shrink: 0;
    image-rendering: auto;
  }
  .rule-card--weapon { box-shadow: inset 3px 0 0 #8a3b2a, 0 1px 0 #2a241d; }
  .rule-card--armor { box-shadow: inset 3px 0 0 #6b7a4a, 0 1px 0 #2a241d; }
  .rule-card--spell { box-shadow: inset 3px 0 0 #4a5a8a, 0 1px 0 #2a241d; }
  .rule-card--magic { box-shadow: inset 3px 0 0 #7a4a8a, 0 1px 0 #2a241d; }
  .catalog-add-list { display: flex; flex-direction: column; gap: .25rem; }"""
if old not in t:
    raise SystemExit("css pattern not found")
p.write_text(t.replace(old, new, 1), encoding="utf-8")
print("css patched")
