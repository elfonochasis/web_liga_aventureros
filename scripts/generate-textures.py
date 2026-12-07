"""
Genera las texturas pixel art de la interfaz (public/ui/*.png).

Estilo inspirado en los RPG de 640x480 y 256 colores: paletas cortas,
tramado ordenado (Bayer) en lugar de degradados suaves y relieves de 1 px.
Todas las texturas son procedurales y originales.

Uso: python3 scripts/generate-textures.py   (requiere Pillow)
"""
import math
import os
import random

from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "ui")
os.makedirs(OUT, exist_ok=True)

BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def hex2rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def shade(v, x, y, pal):
    """Elige color de la paleta para un valor 0..1 con tramado ordenado."""
    v = min(max(v, 0.0), 0.9999) * (len(pal) - 1)
    base = int(v)
    frac = v - base
    t = (BAYER[y % 4][x % 4] + 0.5) / 16
    idx = base + (1 if frac > t else 0)
    return pal[min(idx, len(pal) - 1)]


def value_noise(w, h, period, rnd):
    """Ruido de valor tileable (periodo debe dividir w y h)."""
    gx, gy = w // period, h // period
    grid = [[rnd.random() for _ in range(gx)] for _ in range(gy)]

    def at(x, y):
        fx, fy = x / period, y / period
        x0, y0 = int(fx) % gx, int(fy) % gy
        x1, y1 = (x0 + 1) % gx, (y0 + 1) % gy
        tx, ty = fx - int(fx), fy - int(fy)
        tx, ty = tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty)
        a = grid[y0][x0] * (1 - tx) + grid[y0][x1] * tx
        b = grid[y1][x0] * (1 - tx) + grid[y1][x1] * tx
        return a * (1 - ty) + b * ty

    return at


def fbm(w, h, periods, seed):
    rnd = random.Random(seed)
    layers = [(value_noise(w, h, p, rnd), 1 / (i + 1)) for i, p in enumerate(periods)]
    total = sum(wt for _, wt in layers)
    return lambda x, y: sum(f(x, y) * wt for f, wt in layers) / total


def save(img, name):
    img.save(os.path.join(OUT, name))
    print("✓", name, img.size)


# ------------------------------------------------------------------ piedra de panel
def stone_panel():
    W = H = 128
    pal = [hex2rgb(c) for c in ["#0f0d0b", "#161310", "#1c1814", "#221d18", "#29231d", "#302921", "#3a3127"]]
    n = fbm(W, H, [64, 32, 16, 8, 4], 11)
    img = Image.new("RGB", (W, H))
    px = img.load()
    for y in range(H):
        for x in range(W):
            v = 0.15 + n(x, y) * 0.75
            px[x, y] = shade(v, x, y, pal)
    # grietas: caminos aleatorios oscuros con borde claro
    rnd = random.Random(5)
    for _ in range(0):
        x, y = rnd.randrange(W), rnd.randrange(H)
        for _ in range(rnd.randint(6, 12)):
            px[x % W, y % H] = pal[0]
            px[(x + 1) % W, (y + 1) % H] = pal[4]
            x += rnd.choice([-1, 0, 1, 1])
            y += rnd.choice([0, 1, 1])
    save(img, "stone.png")


# ------------------------------------------------------------------ muro de mazmorra
def dungeon_wall():
    W, H = 128, 96
    pal = [hex2rgb(c) for c in ["#060505", "#0c0a09", "#110e0c", "#16120f", "#1b1713", "#211b16"]]
    n = fbm(W, H, [32, 16, 8, 4], 23)
    rnd = random.Random(3)
    img = Image.new("RGB", (W, H), pal[0])
    px = img.load()
    row_h = 16
    for r in range(H // row_h):
        # bloques de anchura irregular que suman W (para que el mosaico encaje)
        widths, total = [], 0
        while total < W:
            w = rnd.choice([24, 32, 32, 40])
            w = min(w, W - total)
            if W - total - w < 16 and W - total - w > 0:
                w = W - total
            widths.append(w)
            total += w
        off = (r % 2) * 12
        x0 = 0
        tone = []
        for w in widths:
            tone.append(rnd.uniform(-0.12, 0.12))
        for bi, w in enumerate(widths):
            for yy in range(row_h):
                for xx in range(w):
                    x = (x0 + xx + off) % W
                    y = r * row_h + yy
                    if yy == row_h - 1 or xx == w - 1:
                        px[x, y] = pal[0]  # mortero
                        continue
                    v = 0.35 + n(x, y) * 0.5 + tone[bi]
                    if yy == 0 or xx == 0:
                        v += 0.25  # arista iluminada
                    if yy == row_h - 2 or xx == w - 2:
                        v -= 0.2  # arista en sombra
                    px[x, y] = shade(v, x, y, pal)
            x0 += w
    save(img, "wall.png")


# ------------------------------------------------------------------ pergamino
def parchment():
    W = H = 128
    pal = [hex2rgb(c) for c in ["#7a5f38", "#94774a", "#ad8f5c", "#c2a56d", "#d3b880", "#dfc792", "#e8d4a2"]]
    n = fbm(W, H, [64, 32, 16, 4], 41)
    img = Image.new("RGB", (W, H))
    px = img.load()
    for y in range(H):
        for x in range(W):
            v = 0.42 + n(x, y) * 0.62
            px[x, y] = shade(v, x, y, pal)
    save(img, "parchment.png")


# ------------------------------------------------------------------ marco de hierro (9-slice)
def iron_frame():
    S = 32  # tamaño total; el borde mide 8 px
    B = 8
    iron = [hex2rgb(c) for c in ["#1b1916", "#2a2722", "#38342d", "#47423a", "#575047", "#6b6357"]]
    gold = [hex2rgb(c) for c in ["#5a4319", "#8a6a2a", "#b8923f", "#e2c071"]]
    black = (0, 0, 0)
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    px = img.load()
    n = fbm(S, S, [16, 8, 4], 7)
    for y in range(S):
        for x in range(S):
            d = min(x, y, S - 1 - x, S - 1 - y)  # distancia al borde exterior
            if d >= B:
                continue
            if d == 0 or d == B - 1:
                px[x, y] = black + (255,)
                continue
            if d == 5:  # filete dorado incrustado
                lit = (x < S / 2 and y < S / 2 and (x == d or y == d))
                px[x, y] = gold[3 if lit else 2] + (255,)
                continue
            if d == 4 or d == 6:
                px[x, y] = gold[0] + (255,) if d == 4 else iron[0] + (255,)
                continue
            # hierro con relieve: luz arriba-izquierda, sombra abajo-derecha
            top_left = (y == d and x >= d and x <= S - 1 - d) or (x == d and y >= d and y <= S - 1 - d)
            v = 0.35 + n(x, y) * 0.35
            if d == 1:
                v += 0.3 if top_left else -0.25
            if d == 3:
                v -= 0.15
            px[x, y] = shade(v, x, y, iron) + (255,)
    # remaches en las esquinas
    for cx, cy in [(3, 3), (S - 5, 3), (3, S - 5), (S - 5, S - 5)]:
        for yy in range(3):
            for xx in range(3):
                c = gold[3] if (xx == 0 and yy == 0) else gold[2] if xx + yy < 3 else gold[1]
                px[cx + xx, cy + yy] = c + (255,)
        px[cx + 2, cy + 2] = gold[0] + (255,)
    save(img, "frame.png")


# ------------------------------------------------------------------ marco fino (zócalos, retratos)
def thin_frame():
    S, B = 12, 3
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    px = img.load()
    for y in range(S):
        for x in range(S):
            d = min(x, y, S - 1 - x, S - 1 - y)
            if d >= B:
                continue
            if d == 0:
                c = hex2rgb("#000000")
            elif d == 1:
                tl = x <= y and x <= S - 1 - y or y <= x and y <= S - 1 - x
                c = hex2rgb("#a8843f") if (x == 1 or y == 1) else hex2rgb("#5a4319")
            else:
                c = hex2rgb("#000000")
            px[x, y] = c + (255,)
    save(img, "frame-thin.png")


# ------------------------------------------------------------------ orbes de cristal
def orb(name, dark, mid, light, glint):
    """Orbe de cristal engastado en un anillo de hierro (56x56)."""
    S = 56
    R_OUT, R_RING = 27.5, 23.0
    pal = [hex2rgb(c) for c in ["#000000", dark, mid, light]]
    iron = [hex2rgb(c) for c in ["#1b1916", "#2a2722", "#38342d", "#47423a", "#5e5446", "#7a6e5c"]]
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    px = img.load()
    c = (S - 1) / 2
    for y in range(S):
        for x in range(S):
            dx, dy = x - c, y - c
            d = math.hypot(dx, dy)
            if d > R_OUT:
                continue
            if d > R_OUT - 1 or (R_RING - 1 < d <= R_RING):
                px[x, y] = (0, 0, 0, 255)
                continue
            if d > R_RING:  # anillo de hierro con luz arriba-izquierda
                v = 0.5 + (-dx - dy) / (2 * R_OUT) * 0.6
                px[x, y] = shade(v, x, y, iron) + (255,)
                continue
            r = R_RING - 1
            dist = d / r
            v = 0.95 - dist * 0.55 - (dy / r) * 0.25 + (-dx / r) * 0.08
            px[x, y] = shade(v, x, y, pal) + (255,)
    for (gx, gy, w, h) in [(18, 13, 8, 3), (16, 16, 4, 3)]:
        for yy in range(h):
            for xx in range(w):
                px[gx + xx, gy + yy] = hex2rgb(glint) + (255,)
    save(img, f"orb-{name}.png")


if __name__ == "__main__":
    stone_panel()
    dungeon_wall()
    parchment()
    iron_frame()
    thin_frame()
    orb("red", "#3a0604", "#8e140e", "#d0281c", "#ff9a8a")
    orb("blue", "#06103a", "#14318e", "#2f5fd8", "#a9c4ff")
    orb("gold", "#3a2604", "#8e620e", "#d8a12c", "#fff0b0")
    orb("green", "#0a2206", "#235a14", "#4f9a2c", "#c8f0a0")
