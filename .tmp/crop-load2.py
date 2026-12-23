from PIL import Image

im = Image.open(r".tmp\cronicas-thumb.png")
print(im.size)
w, h = im.size
# The enlarged page-1 thumbnail includes the full sheet. Load panel is bottom-right.
load = im.crop((int(w * 0.52), int(h * 0.70), int(w * 0.96), int(h * 0.96)))
load = load.resize((load.width * 3, load.height * 3), Image.Resampling.NEAREST)
load.save(r".tmp\cronicas-loadbox.png")
print("load", load.size)
