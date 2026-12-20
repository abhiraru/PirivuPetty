import { isPublicLinkAvailable } from "@/modules/receipts/rules";
import { receiptPdfResponse } from "@/modules/receipts/pdfResponse";
import { getReceiptByToken } from "@/modules/receipts/service";

/** The PDF behind the private link. Unknown, cancelled and closed-festival links all answer the same way. */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const r = await getReceiptByToken(token);
  if (!r || !isPublicLinkAvailable(r.festivalStatus, r.status)) return new Response("This receipt is not available.", { status: 404, headers: { "Cache-Control": "private, no-store" } });
  return receiptPdfResponse(r);
}
