import sharp from "sharp";

const texts = [
  [280, 290, "Aldric el Valiente", 18],
  [570, 290, "Guerrero", 16],
  [835, 290, "3", 16],
  [920, 290, "4500", 14],
  [280, 357, "Legal", 14],
  [470, 357, "12", 14],
  [640, 357, "+1", 14],
  [500, 468, "5", 22],
  [590, 500, "14", 18],
  [670, 500, "18", 18],
  [700, 548, "d8", 14],
  [305, 660, "16", 20],
  [305, 726, "12", 20],
  [305, 794, "15", 20],
  [305, 860, "9", 20],
  [305, 926, "11", 20],
  [305, 992, "13", 20],
  [475, 672, "+3", 14],
  [475, 738, "+1", 14],
  [475, 806, "+2", 14],
  [475, 872, "-1", 14],
  [475, 938, "0", 14],
  [475, 1004, "+1", 14],
  [275, 1115, "Espada larga", 13],
  [575, 1115, "1d8", 13],
  [280, 1425, "Comun, Enano", 13],
];

const parts = texts
  .map(
    ([x, y, t, size]) =>
      `<text x="${x}" y="${y}" fill="#111" font-size="${size}" font-family="Helvetica, Arial, sans-serif" font-weight="700">${t}</text>`,
  )
  .join("");

await sharp("tmp-calib/page-1.jpg")
  .composite([{ input: Buffer.from(`<svg width="1240" height="1754">${parts}</svg>`), top: 0, left: 0 }])
  .jpeg({ quality: 88 })
  .toFile("tmp-calib/preview-filled.jpg");

await sharp("tmp-calib/preview-filled.jpg").extract({ left: 200, top: 250, width: 850, height: 320 }).toFile("tmp-calib/prev-top.jpg");
await sharp("tmp-calib/preview-filled.jpg").extract({ left: 450, top: 400, width: 400, height: 200 }).toFile("tmp-calib/prev-combat.jpg");
await sharp("tmp-calib/preview-filled.jpg").extract({ left: 200, top: 1080, width: 700, height: 400 }).toFile("tmp-calib/prev-weapons.jpg");
console.log("ok");
