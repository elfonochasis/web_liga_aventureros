from PIL import Image

src = r"c:\Users\elfon\AppData\Roaming\Cursor\browser-screenshots\page-2026-12-23T17-16-32-259Z.png"
im = Image.open(src)
print("shot", im.size)
# Left thumbnail of page 1 sits roughly x 70-250, y 90-310 in the viewer.
thumb = im.crop((60, 85, 270, 330))
thumb = thumb.resize((thumb.width * 4, thumb.height * 4), Image.Resampling.NEAREST)
thumb.save(r".tmp\cronicas-thumb.png")
# Also crop the visible bottom strip of the main page.
bottom = im.crop((300, 680, 1000, 780))
bottom = bottom.resize((bottom.width * 2, bottom.height * 2), Image.Resampling.NEAREST)
bottom.save(r".tmp\cronicas-bottom.png")
print("saved crops")
