import pymupdf

doc = pymupdf.open(r"assets\templates\cronicas-sheet.pdf")
page = doc[0]
print("page", page.rect)
# Load row sits near PDF y=159 from bottom.
clip = pymupdf.Rect(330, page.rect.height - 220, page.rect.width - 10, page.rect.height - 20)
pix = page.get_pixmap(matrix=pymupdf.Matrix(3, 3), clip=clip, alpha=False)
pix.save(r".tmp\cronicas-load-raster.png")
full = page.get_pixmap(matrix=pymupdf.Matrix(1.6, 1.6), alpha=False)
full.save(r".tmp\cronicas-full-raster.png")
print("saved", pix.width, pix.height)

# Also dump text near the load widgets.
for b in page.get_text("blocks"):
    x0, y0, x1, y1, text, *_ = b
    if y0 > page.rect.height - 240:
        print(round(x0, 1), round(y0, 1), repr(text.strip()[:120]))
