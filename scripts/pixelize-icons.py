import json, re, sys
from playwright.sync_api import sync_playwright
# Uso: python3 scripts/pixelize-icons.py  (requiere: pip install playwright && playwright install chromium)
# Para añadir iconos, amplía NAMES con nombres de https://game-icons.net
NAMES = ["anvil-impact", "backpack", "beer-stein", "black-flag", "book-cover", "bookmarklet", "broadsword", "campfire", "cancel", "candle-light", "castle", "castle-ruins", "checked-shield", "compass", "cracked-shield", "crossed-sabres", "crossed-swords", "crown", "crowned-skull", "death-skull", "dice-twenty-faces-twenty", "dragon-head", "dungeon-gate", "entry-door", "exit-door", "graveyard", "grim-reaper", "holy-grail", "hood", "horned-helm", "hourglass", "key", "knight-banner", "laurels-trophy", "magic-portal", "medal", "open-book", "open-treasure-chest", "party-flags", "pentacle", "podium", "quill-ink", "rolling-dices", "rune-stone", "scroll-quill", "scroll-unfurled", "skull-crossed-bones", "spell-book", "stone-tablet", "sword-brandish", "swords-emblem", "three-friends", "tied-scroll", "tombstone", "torch", "tower-flag", "treasure-map", "trophy", "two-coins", "upgrade", "visored-helm", "wax-seal", "wizard-staff"]
allicons = json.load(open('node_modules/@iconify-json/game-icons/icons.json'))['icons']
icons = {n: allicons[n]['body'] for n in NAMES}
JS = """
async ([icons, n]) => {
  const out = {};
  for (const [name, body] of Object.entries(icons)) {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512' width='${n*8}' height='${n*8}'>${body.replace(/currentColor/g,'#000')}</svg>`;
    const img = new Image();
    img.src = 'data:image/svg+xml;base64,' + btoa(svg);
    await img.decode();
    // dibujar grande y reducir por bloques para decidir cada píxel por cobertura
    const big = document.createElement('canvas'); big.width = big.height = n*8;
    const bctx = big.getContext('2d'); bctx.drawImage(img, 0, 0);
    const d = bctx.getImageData(0,0,n*8,n*8).data;
    const rows = [];
    for (let y=0;y<n;y++){ let row='';
      for (let x=0;x<n;x++){ let s=0;
        for (let yy=0;yy<8;yy++) for (let xx=0;xx<8;xx++) s += d[((y*8+yy)*n*8 + (x*8+xx))*4+3];
        row += (s/(64*255) > 0.42) ? '#' : '.'; }
      rows.push(row); }
    out[name] = rows;
  }
  return out;
}
"""
res = {}
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); pg.goto('about:blank')
    for n in (16, 24):
        res[n] = pg.evaluate(JS, [icons, n])
    b.close()

def to_path(rows):
    parts=[]
    for y,row in enumerate(rows):
        for m in re.finditer(r'#+', row):
            parts.append(f"M{m.start()} {y}h{m.end()-m.start()}v1h-{m.end()-m.start()}z")
    return ''.join(parts)

with open('lib/game-icons.ts','w') as f:
    f.write('// Iconos de game-icons.net (https://game-icons.net), licencia CC BY 3.0.\n')
    f.write('// Autores: Lorc, Delapouite y colaboradores.\n')
    f.write('// Rasterizados a rejillas de 16x16 y 24x24 píxeles para un acabado pixel art\n')
    f.write('// (generado con scripts/pixelize-icons.py a partir de @iconify-json/game-icons).\n\n')
    for n in (16,24):
        data={k:to_path(v) for k,v in res[n].items()}
        f.write(f'export const pixelIcons{n} = ' + json.dumps(data, indent=1) + ' as const;\n\n')
    f.write('export type GameIconName = keyof typeof pixelIcons16;\n')
