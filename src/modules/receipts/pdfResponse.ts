import { renderReceiptPdf } from "./pdf";
import type { ReceiptView } from "./service";

/** A PDF download for one receipt. `no-store` because it is a personal document. */
export async function receiptPdfResponse(r: ReceiptView, disposition: "attachment" | "inline" = "attachment"): Promise<Response> {
  const bytes = await renderReceiptPdf({ number: r.number, issuedAt: r.issuedAt, snapshot: r.snapshot });
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${disposition}; filename="Receipt-${r.number}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
