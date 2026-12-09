import sharp from "sharp";

// Recorte limpio CA/PG + rejilla fina
await sharp("tmp-calib/page-1.jpg")
  .extract({ left: 460, top: 400, width: 360, height: 180 })
  .jpeg({ quality: 95 })
  .toFile("tmp-calib/ca-raw.jpg");

const { data, info } = await sharp("tmp-calib/ca-raw.jpg").greyscale().raw().toBuffer({ resolveWithObject: true });
const w = info.width;
const at = (x, y) => data[y * w + x];

// Buscar interior blanco del escudo CA (óvalo/píldora a la izquierda)
const blobs = [];
for (let y = 10; y < 120; y += 2) {
  for (let x = 10; x < 120; x += 2) {
    if (at(x, y) < 200) continue;
    let L = x,
      R = x,
      T = y,
      B = y;
    while (L > 0 && at(L, y) > 150) L--;
    while (R < 200 && at(R, y) > 150) R++;
    while (T > 0 && at(x, T) > 150) T--;
    while (B < 160 && at(x, B) > 150) B++;
    const bw = R - L,
      bh = B - T;
    if (bw < 35 || bw > 100 || bh < 45 || bh > 110) continue;
    if (at(L, ((T + B) / 2) | 0) > 140) continue;
    const cx = ((L + R) / 2) | 0,
      cy = ((T + B) / 2) | 0;
    if (blobs.some((b) => Math.abs(b.cx - cx) < 15 && Math.abs(b.cy - cy) < 15)) continue;
    blobs.push({ cx, cy, bw, bh, absX: 460 + cx, absY: 400 + cy });
  }
}
console.log("blobs", blobs);

// Slash in PG: thin dark diagonal-ish
for (let y = 40; y < 140; y++) {
  for (let x = 120; x < 280; x++) {
    if (at(x, y) > 40) continue;
    if (at(x - 3, y) > 200 && at(x + 3, y) > 200) {
      console.log("slash-ish", { localX: x, localY: y, absX: 460 + x, absY: 400 + y });
      x += 20;
    }
  }
}
