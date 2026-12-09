import sharp from "sharp";

const { data, info } = await sharp("tmp-calib/page-1.jpg").greyscale().raw().toBuffer({ resolveWithObject: true });
const w = info.width;
const at = (x, y) => data[y * w + x];

// Buscar líneas horizontales largas en zona de cabecera (contenido, no banner)
console.log("=== long horizontal strokes y=240..420 ===");
for (let y = 240; y < 420; y++) {
  let runs = [];
  let run = null;
  for (let x = 220; x < 980; x++) {
    const dark = at(x, y) < 70;
    if (dark && !run) run = { x0: x, x1: x };
    else if (dark && run) run.x1 = x;
    else if (!dark && run) {
      if (run.x1 - run.x0 >= 40) runs.push({ ...run, len: run.x1 - run.x0 });
      run = null;
    }
  }
  if (run && run.x1 - run.x0 >= 40) runs.push({ ...run, len: run.x1 - run.x0 });
  const long = runs.filter((r) => r.len >= 50);
  if (long.length >= 2) console.log(y, long.map((r) => `${r.x0}-${r.x1}(${r.len})`).join(" "));
}

// PG box: dashed rectangle - find by many short dark runs
console.log("\n=== PG dashed area heatmap ===");
for (let y = 320; y <= 450; y += 5) {
  let row = `${y}:`;
  for (let x = 540; x <= 920; x += 20) {
    const v = at(x, y);
    row += v < 90 ? "#" : v < 160 ? "." : " ";
  }
  console.log(row);
}

// CA pill - look for oval white interior left of PG
console.log("\n=== CA region ===");
for (let y = 300; y <= 400; y += 5) {
  let row = `${y}:`;
  for (let x = 480; x <= 680; x += 15) {
    const v = at(x, y);
    row += v < 90 ? "#" : v < 160 ? "." : " ";
  }
  console.log(row);
}

// MOD line x for FUE row (cy=660)
console.log("\n=== MOD lines x at attr rows ===");
for (const cy of [660, 726, 794, 860, 926, 992]) {
  const dark = [];
  for (let x = 350; x < 560; x++) {
    // línea suele estar un poco bajo el centro del nombre
    if (at(x, cy + 8) < 80) dark.push(x);
  }
  // cluster
  const segs = [];
  let run = null;
  for (const x of dark) {
    if (!run) run = { x0: x, x1: x };
    else if (x <= run.x1 + 2) run.x1 = x;
    else {
      segs.push(run);
      run = { x0: x, x1: x };
    }
  }
  if (run) segs.push(run);
  console.log(cy, segs);
}
