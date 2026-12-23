import { readFile, writeFile } from "node:fs/promises";
import { PDFDocument, PDFName, PDFNumber } from "pdf-lib";

const RICH_TEXT = 1 << 25;
const bytes = await readFile("assets/templates/cronicas-sheet.pdf");
const doc = await PDFDocument.load(bytes);
const form = doc.getForm();
for (const field of form.getFields()) {
  const dict = field.acroField.dict;
  const ff = dict.lookup(PDFName.of("Ff"));
  const flags = ff instanceof PDFNumber ? ff.asNumber() : 0;
  if (flags & RICH_TEXT) {
    dict.set(PDFName.of("Ff"), PDFNumber.of(flags & ~RICH_TEXT));
    dict.delete(PDFName.of("RV"));
  }
}
for (const [name, value] of [
  ["FUEVE", "99"],
  ["LIMCARGA", "LC"],
  ["VE", "VE"],
  ["ExtrasVE", "EX"],
  ["ca", "CA"],
  ["acdes", "DX"],
]) {
  try {
    form.getTextField(name).setText(value);
  } catch {
    console.log("missing", name);
  }
}
await writeFile(".tmp/cronicas-fueve.pdf", await doc.save());
console.log("wrote .tmp/cronicas-fueve.pdf");
