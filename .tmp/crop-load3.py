from PIL import Image

im = Image.open(r".tmp\cronicas-thumb.png").convert("RGB")
w, h = im.size
px = im.load()
xs, ys = [], []
for y in range(h):
    for x in range(w):
        r, g, b = px[x, y]
        if r > 240 and g > 240 and b > 240:
            xs.append(x)
            ys.append(y)
print("white", min(xs), min(ys), max(xs), max(ys))
page = im.crop((min(xs), min(ys), max(xs) + 1, max(ys) + 1))
pw, ph = page.size
print("page", pw, ph)
load = page.crop((int(pw * 0.50), int(ph * 0.72), pw - 2, ph - 2))
load = load.resize((load.width * 5, load.height * 5), Image.Resampling.NEAREST)
load.save(r".tmp\cronicas-loadbox.png")
print("saved", load.size)
