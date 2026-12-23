import pymupdf

doc = pymupdf.open(r".tmp\kael-liga.pdf")
page = doc[0]
clip = pymupdf.Rect(300, 250, 600, 380)
pix = page.get_pixmap(matrix=pymupdf.Matrix(3, 3), clip=clip, alpha=False)
pix.save(r".tmp\kael-ca-raster.png")
print("saved")
