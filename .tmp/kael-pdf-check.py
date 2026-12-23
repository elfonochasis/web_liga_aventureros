import pymupdf

doc = pymupdf.open(r".tmp\kael-liga.pdf")
print("pages", doc.page_count)
page = doc[0]
clip = pymupdf.Rect(330, page.rect.height - 220, page.rect.width - 10, page.rect.height - 20)
pix = page.get_pixmap(matrix=pymupdf.Matrix(3, 3), clip=clip, alpha=False)
pix.save(r".tmp\kael-load-raster.png")
print("--- load text ---")
for b in page.get_text("blocks"):
    x0, y0, x1, y1, text, *_ = b
    if y0 > 430:
        t = text.strip().replace("\n", " | ")
        if t:
            print(round(x0, 1), round(y0, 1), t[:160])
# CA shield area
print("--- ca text ---")
for b in page.get_text("blocks"):
    x0, y0, x1, y1, text, *_ = b
    if 240 < y0 < 360 and x0 > 450:
        print(round(x0, 1), round(y0, 1), repr(text.strip()[:80]))
