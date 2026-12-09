import sharp from "sharp";

await sharp("tmp-calib/page-1.jpg")
  .extract({ left: 340, top: 390, width: 200, height: 160 })
  .jpeg({ quality: 95 })
  .toFile("tmp-calib/ca-only.jpg");

const marks = [
  [380, 450, "A"],
  [420, 460, "B"],
  [450, 470, "C"],
  [480, 455, "D"],
  [500, 468, "E"],
];
const parts = marks
  .map(
    ([x, y, l]) =>
      `<circle cx="${x - 340}" cy="${y - 390}" r="4" fill="red"/><text x="${x - 340 + 6}" y="${y - 390}" fill="red" font-size="12">${l}</text>`,
  )
  .join("");
await sharp("tmp-calib/page-1.jpg")
  .extract({ left: 340, top: 390, width: 280, height: 160 })
  .toFile("tmp-calib/_ca-base.jpg");
await sharp("tmp-calib/_ca-base.jpg")
  .composite([{ input: Buffer.from(`<svg width="280" height="160">${parts}</svg>`), top: 0, left: 0 }])
  .jpeg({ quality: 95 })
  .toFile("tmp-calib/ca-marks.jpg");
console.log("ok");
