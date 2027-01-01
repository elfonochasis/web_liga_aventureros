# Vectoriza los símbolos clásicos de mazmorra (CC0, Mark Gosbell) a paths SVG de 100x100 (o 200x100 / 300x100).
# Uso: python3 scripts/vectorize-dungeon-symbols.py <carpeta simbolos-clasicos/mazmorra>  (pip install potracer pillow numpy)
# Escribe symbols.json; lib/dungeon-symbols.ts se rehace a partir de él.
import glob, os, sys, json, numpy as np, potrace
from PIL import Image
src=sys.argv[1].rstrip('/')+'/'
out={}
for f in sorted(glob.glob(src+'*.webp')):
    name=os.path.basename(f).rsplit('-',1)[0]
    im=Image.open(f).convert('RGBA'); bg=Image.new('RGBA',im.size,'white'); bg.alpha_composite(im)
    g=np.array(bg.convert('L').resize((im.width*4,im.height*4),Image.LANCZOS))<128
    bm=potrace.Bitmap(~g); path=bm.trace(turdsize=4,alphamax=1.0,opticurve=True,opttolerance=0.2)
    n=lambda v: f"{round(v, 1) + 0:g}"  # «50.0» → «50», «-0.0» → «0»
    s=lambda p: f"{n(p.x/4)} {n(p.y/4)}"
    d=[]
    for c in path:
        d.append("M"+s(c.start_point))
        for seg in c:
            if seg.is_corner: d.append("L"+s(seg.c)+" L"+s(seg.end_point))
            else: d.append("C"+s(seg.c1)+" "+s(seg.c2)+" "+s(seg.end_point))
        d.append("Z")
    out[name]={"w":im.width,"h":im.height,"d":" ".join(d)}
json.dump(out,open('symbols.json','w'))
print(len(out), sum(len(v['d']) for v in out.values()))
