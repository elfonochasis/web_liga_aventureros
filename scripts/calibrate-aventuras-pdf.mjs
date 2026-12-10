/**
 * Extrae páginas de aventuras-sheet.pdf y genera PDF de calibración
 * con los anclajes de lib/export/aventuras-field-map.ts.
 *
 * Uso: node scripts/calibrate-aventuras-pdf.mjs
 */
import fs from "fs";
import path from "path";
import zlib from "zlib";
import { fileURLToPath } from "url";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const templatePath = path.join(root, "assets", "templates", "aventuras-sheet.pdf");
const outDir = path.join(root, "tmp-calib");
fs.mkdirSync(outDir, { recursive: true });

/** Marcadores imagen (top-left) — mantener en sync con AVENTURAS_CALIB_MARKS_* del field-map. */
const MARKS_P1 = [
  ["nombre", 280, 290],
  ["clase", 570, 290],
  ["nivel", 835, 290],
  ["px", 920, 290],
  ["ali", 280, 357],
  ["mov", 470, 357],
  ["ini", 640, 357],
  ["ca", 318, 470],
  ["pgA", 540, 490],
  ["pgM", 640, 490],
  ["dado", 580, 545],
  ["fue", 305, 660],
  ["des", 305, 726],
  ["con", 305, 794],
  ["int", 305, 860],
  ["sab", 305, 926],
  ["car", 305, 992],
  ["sv0", 728, 630],
  ["sv1", 728, 688],
  ["sv2", 728, 746],
  ["sv3", 728, 804],
  ["sv4", 728, 862],
  ["ar1", 275, 1120],
  ["atk1", 528, 1120],
  ["dmg1", 605, 1120],
  ["t0", 314, 1305],
  ["t9", 782, 1305],
  ["idi", 380, 1425],
  ["jug", 780, 1425],
];
const MARKS_P2 = [
  ["hab", 250, 320],
  ["conj", 250, 620],
  ["eq", 250, 990],
  ["notas", 250, 1280],
];

function extractImages(pdfBytes) {
  const s = pdfBytes.toString("binary");
  const re = /(\d+)\s+0\s+obj\s*(<<[\s\S]*?>>)\s*stream\r?\n([\s\S]*?)endstream/g;
  const imgs = [];
  let m;
  while ((m = re.exec(s))) {
    const dict = m[2];
    if (!dict.includes("/Subtype /Image") && !dict.includes("/Subtype/Image")) continue;
    const w = Number((dict.match(/\/Width\s+(\d+)/) || [])[1]);
    const h = Number((dict.match(/\/Height\s+(\d+)/) || [])[1]);
    let raw = Buffer.from(m[3], "binary");
    if (raw[raw.length - 1] === 0x0a) raw = raw.subarray(0, raw.length - 1);
    if (raw[raw.length - 1] === 0x0d) raw = raw.subarray(0, raw.length - 1);
    const fstr = [...dict.matchAll(/\/Filter\s*(\[[^\]]+\]|\/\w+)/g)].map((x) => x[1]).join(" ");
    let out = raw;
    if (fstr.includes("FlateDecode")) out = zlib.inflateSync(raw);
    imgs.push({ w, h, bytes: out });
  }
  return imgs;
}

async function main() {
  const bytes = fs.readFileSync(templatePath);
  const imgs = extractImages(bytes);
  imgs.forEach((img, i) => {
    fs.writeFileSync(path.join(outDir, `page-${i + 1}.jpg`), img.bytes);
  });

  const doc = await PDFDocument.load(bytes);
  const pages = doc.getPages();
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.85, 0.05, 0.05);

  const drawMarks = (page, marks, imgW, imgH) => {
    const { width, height } = page.getSize();
    for (const [label, ix, iy] of marks) {
      const x = ix * (width / imgW);
      const y = height - iy * (height / imgH);
      page.drawCircle({ x, y, size: 3, color: ink });
      page.drawText(label, { x: x + 4, y: y - 2, size: 7, font, color: ink });
    }
  };

  drawMarks(pages[0], MARKS_P1, imgs[0].w, imgs[0].h);
  if (pages[1] && imgs[1]) drawMarks(pages[1], MARKS_P2, imgs[1].w, imgs[1].h);

  const outPdf = path.join(outDir, "aventuras-calibration.pdf");
  fs.writeFileSync(outPdf, await doc.save());
  console.log("wrote", outPdf);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
