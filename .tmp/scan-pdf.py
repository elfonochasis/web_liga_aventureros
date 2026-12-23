import re, zlib
from pathlib import Path

for name in [".tmp/cronicas-fueve.pdf", "assets/templates/cronicas-sheet.pdf"]:
    data = Path(name).read_bytes()
    print("FILE", name, "size", len(data))
    hits = 0
    for m in re.finditer(rb"stream\r?\n(.*?)\r?\nendstream", data, re.S):
        raw = m.group(1)
        try:
            txt = zlib.decompress(raw)
        except Exception:
            txt = raw
        if b"99" in txt or b"FUEVE" in txt or b"LIMITE" in txt or b"CARGA" in txt or b"FUE" in txt:
            s = txt.decode("latin1", "replace")
            if any(k in s for k in ("99", "FUEVE", "LIMITE", "CARGA", "Extras")):
                hits += 1
                if hits <= 6:
                    print("--- stream", hits, "len", len(s))
                    for key in ("99", "FUEVE", "LIMITE", "CARGA", "VE", "FUE"):
                        p = s.find(key)
                        if p >= 0:
                            print(key, repr(s[max(0, p - 50) : p + 70]))
    print("hits", hits)
