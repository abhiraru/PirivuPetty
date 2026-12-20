import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { formatMoney, formatReceiptDate, wrapText } from "./format";
import type { ReceiptSnapshot } from "./snapshot";

const A5 = { w: 419.53, h: 595.28 };
const M = 32;
const INK = rgb(0.078, 0.137, 0.122);
const MUTED = rgb(0.357, 0.42, 0.4);
const TEAL = rgb(0.043, 0.247, 0.259);
const SAFFRON = rgb(0.941, 0.663, 0.231);
const GOOD = rgb(0.09, 0.447, 0.31);
const LINE = rgb(0.867, 0.894, 0.878);

const MODE_LABEL = { CASH: "Cash", CHEQUE: "Cheque", ONLINE: "Online" } as const;

let fonts: Promise<{ regular: Buffer; bold: Buffer }> | undefined;
const loadFonts = () =>
  (fonts ??= (async () => {
    const dir = path.join(process.cwd(), "src/modules/receipts/fonts");
    const [regular, bold] = await Promise.all([readFile(path.join(dir, "NotoSans-Regular.ttf")), readFile(path.join(dir, "NotoSans-Bold.ttf"))]);
    return { regular, bold };
  })());

/** Cuts text to fit a width, ending with an ellipsis. */
function fit(text: string, width: number, font: PDFFont, size: number): string {
  if (font.widthOfTextAtSize(text, size) <= width) return text;
  let t = text;
  while (t.length > 1 && font.widthOfTextAtSize(`${t}…`, size) > width) t = t.slice(0, -1);
  return `${t}…`;
}

/** One receipt as an A5 PDF. Draws only from the saved snapshot, so it never changes after it was issued. */
export async function renderReceiptPdf(r: { number: string; issuedAt: Date; snapshot: ReceiptSnapshot }): Promise<Uint8Array> {
  const s = r.snapshot;
  const { regular, bold } = await loadFonts();
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(`Receipt ${r.number}`);
  pdf.setAuthor(s.committee);
  pdf.setProducer("PIRIVUPETTY");
  const font = await pdf.embedFont(regular, { subset: true });
  const fontB = await pdf.embedFont(bold, { subset: true });

  const text = (page: PDFPage, t: string, x: number, y: number, size: number, o: { bold?: boolean; color?: ReturnType<typeof rgb>; right?: boolean } = {}) => {
    const f = o.bold ? fontB : font;
    page.drawText(t, { x: o.right ? x - f.widthOfTextAtSize(t, size) : x, y, size, font: f, color: o.color ?? INK });
  };

  let page = pdf.addPage([A5.w, A5.h]);
  // Header band
  page.drawRectangle({ x: 0, y: A5.h - 92, width: A5.w, height: 92, color: TEAL });
  text(page, s.committee, M, A5.h - 38, 15, { bold: true, color: rgb(1, 1, 1) });
  text(page, s.festivalName, M, A5.h - 58, 11, { color: rgb(0.75, 0.85, 0.83) });
  text(page, s.title.toUpperCase(), A5.w - M, A5.h - 38, 11, { bold: true, color: SAFFRON, right: true });
  page.drawRectangle({ x: 0, y: A5.h - 95, width: A5.w, height: 3, color: SAFFRON });

  let y = A5.h - 128;
  text(page, "Receipt no.", M, y, 9, { color: MUTED });
  text(page, "Date issued", A5.w - M, y, 9, { color: MUTED, right: true });
  y -= 16;
  text(page, r.number, M, y, 12, { bold: true });
  text(page, formatReceiptDate(r.issuedAt), A5.w - M, y, 12, { bold: true, right: true });

  y -= 34;
  text(page, "Received with thanks from", M, y, 9, { color: MUTED });
  y -= 20;
  for (const line of wrapText(s.household.name, A5.w - 2 * M, (t) => fontB.widthOfTextAtSize(t, 15))) {
    text(page, line, M, y, 15, { bold: true });
    y -= 19;
  }
  for (const line of wrapText(`${s.household.address}, ${s.household.area}`, A5.w - 2 * M, (t) => font.widthOfTextAtSize(t, 10.5))) {
    text(page, line, M, y, 10.5, { color: MUTED });
    y -= 14;
  }

  // Payments table
  y -= 14;
  const col = { date: M, mode: M + 78, ref: M + 140, amount: A5.w - M };
  const head = () => {
    page.drawRectangle({ x: M - 6, y: y - 6, width: A5.w - 2 * M + 12, height: 22, color: rgb(0.953, 0.965, 0.957) });
    text(page, "Date", col.date, y, 9, { bold: true, color: MUTED });
    text(page, "Method", col.mode, y, 9, { bold: true, color: MUTED });
    text(page, "Reference", col.ref, y, 9, { bold: true, color: MUTED });
    text(page, "Amount", col.amount, y, 9, { bold: true, color: MUTED, right: true });
    y -= 24;
  };
  head();
  for (const p of s.payments) {
    if (y < M + 150) {
      page = pdf.addPage([A5.w, A5.h]);
      y = A5.h - M - 10;
      head();
    }
    text(page, formatReceiptDate(p.date), col.date, y, 10.5);
    text(page, MODE_LABEL[p.mode], col.mode, y, 10.5);
    text(page, fit(p.reference ?? "–", col.amount - 74 - col.ref, font, 10.5), col.ref, y, 10.5, { color: p.reference ? INK : MUTED });
    text(page, formatMoney(p.amountPaise), col.amount, y, 10.5, { right: true });
    y -= 8;
    page.drawLine({ start: { x: M, y }, end: { x: A5.w - M, y }, thickness: 0.5, color: LINE });
    y -= 16;
  }

  // Totals
  y -= 6;
  text(page, "Promised", M, y, 10.5, { color: MUTED });
  text(page, formatMoney(s.pledgePaise), A5.w - M, y, 10.5, { right: true });
  y -= 26;
  text(page, "Total received", M, y, 13, { bold: true });
  text(page, formatMoney(s.totalPaise), A5.w - M, y, 17, { bold: true, right: true });
  y -= 30;
  const badge = "PAID IN FULL";
  const bw = fontB.widthOfTextAtSize(badge, 10) + 24;
  page.drawRectangle({ x: M, y: y - 6, width: bw, height: 24, borderColor: GOOD, borderWidth: 1.4, color: rgb(0.867, 0.953, 0.91) });
  text(page, badge, M + 12, y + 2, 10, { bold: true, color: GOOD });

  // Closing lines, kept near the foot of the last page
  text(page, s.thanks, M, M + 34, 10.5);
  page.drawLine({ start: { x: M, y: M + 22 }, end: { x: A5.w - M, y: M + 22 }, thickness: 0.5, color: LINE });
  text(page, s.footer, M, M + 8, 8.5, { color: MUTED });
  return pdf.save();
}
