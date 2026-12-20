import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, degrees, rgb, type PDFFont } from "pdf-lib";
import { receiptFill } from "./fill";
import { FORM } from "./layout";
import type { ReceiptSnapshot } from "./snapshot";

const W = 595.28; // A5 landscape width in points; the form picture is scaled to fill it
const K = W / FORM.w;
const H = FORM.h * K;
const INK = rgb(0.08, 0.1, 0.35); // pen blue

let assets: Promise<{ regular: Buffer; form: Buffer }> | undefined;
const load = () =>
  (assets ??= (async () => {
    const [regular, form] = await Promise.all([
      readFile(path.join(process.cwd(), "src/modules/receipts/fonts/NotoSans-Regular.ttf")),
      readFile(path.join(process.cwd(), "public/receipt-form.jpg")),
    ]);
    return { regular, form };
  })());

/** Shrinks text to fit a width (down to 65%), then cuts it with an ellipsis. */
function fitted(text: string, max: number, size: number, font: PDFFont): { text: string; size: number } {
  let s = size;
  while (s > size * 0.65 && font.widthOfTextAtSize(text, s) > max) s -= size * 0.05;
  let t = text;
  while (t.length > 1 && font.widthOfTextAtSize(t, s) > max) t = t.slice(0, -1);
  return { text: t === text ? t : `${t.trimEnd()}…`, size: s };
}

/** One receipt: the committee's printed form with this household's details written on it. Drawn only from the saved snapshot. */
export async function renderReceiptPdf(r: { number: string; issuedAt: Date; snapshot: ReceiptSnapshot }): Promise<Uint8Array> {
  const f = receiptFill(r);
  const { regular, form } = await load();
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(`Receipt ${r.number}`);
  pdf.setAuthor(r.snapshot.committee);
  pdf.setProducer("PIRIVUPETTY");
  const font = await pdf.embedFont(regular, { subset: true });
  const page = pdf.addPage([W, H]);
  page.drawImage(await pdf.embedJpg(form), { x: 0, y: 0, width: W, height: H });

  const write = (t: string, box: { x: number; y: number; size: number; max?: number }, o: { rotate?: boolean } = {}) => {
    if (!t) return;
    const { text, size } = box.max ? fitted(t, box.max * K, box.size * K, font) : { text: t, size: box.size * K };
    page.drawText(text, { x: box.x * K, y: (FORM.h - box.y) * K, size, font, color: INK, rotate: o.rotate ? degrees(90) : undefined });
  };

  write(f.number, FORM.number);
  write(f.date, FORM.date);
  write(f.from, FORM.from);
  write(f.address, FORM.address);
  write(f.words, FORM.words);
  write(f.reference, FORM.reference);
  write(f.remarks, FORM.remarks);
  write(f.amount, FORM.amount);
  write(f.donation, FORM.donation, { rotate: true });

  const half = FORM.tick.half * K;
  for (const m of f.modes) {
    const cx = FORM.tick[m].x * K;
    const cy = (FORM.h - FORM.tick[m].y) * K;
    page.drawLine({ start: { x: cx - half, y: cy }, end: { x: cx - half * 0.3, y: cy - half * 0.8 }, thickness: 2, color: INK });
    page.drawLine({ start: { x: cx - half * 0.3, y: cy - half * 0.8 }, end: { x: cx + half * 1.1, y: cy + half * 1.2 }, thickness: 2, color: INK });
  }
  return pdf.save();
}
