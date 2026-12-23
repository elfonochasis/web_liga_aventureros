from PIL import Image

src = r"c:\Users\elfon\AppData\Roaming\Cursor\browser-screenshots\page-2026-12-23T17-16-32-259Z.png"
im = Image.open(src)
# Find the blue selection border of the page-1 thumbnail.
px = im.load()
w, h = im.size
blues = []
for y in range(h):
    for x in range(min(320, w)):
        r, g, b = px[x, y][:3]
        if b > 180 and r < 120 and g < 170:
            blues.append((x, y))
xs = [p[0] for p in blues]
ys = [p[1] for p in blues]
print("blue box", min(xs), min(ys), max(xs), max(ys), "n", len(blues))
box = (min(xs), min(ys), max(xs) + 1, max(ys) + 1)
thumb = im.crop(box)
# Bottom-right load panel of the character sheet.
load = thumb.crop((int(thumb.width * 0.48), int(thumb.height * 0.68), thumb.width - 4, thumb.height - 8))
load = load.resize((load.width * 8, load.height * 8), Image.Resampling.NEAREST)
load.save(r".tmp\cronicas-loadbox.png")
inv = thumb.crop((4, int(thumb.height * 0.68), int(thumb.width * 0.52), thumb.height - 8))
inv = inv.resize((inv.width * 8, inv.height * 8), Image.Resampling.NEAREST)
inv.save(r".tmp\cronicas-invbox.png")
print("thumb", thumb.size, "saved")
