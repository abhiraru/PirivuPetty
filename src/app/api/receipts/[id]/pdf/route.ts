import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { assignedAreaIds, canViewArea } from "@/modules/collections/access";
import { receiptPdfResponse } from "@/modules/receipts/pdfResponse";
import { getReceiptById } from "@/modules/receipts/service";

/**
 * Staff copy of a receipt. Works after the festival is closed (the private link does not), so admin and treasurer
 * can still reprint. Collectors only reach receipts in their own area; the president is read-only.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Forbidden", { status: 403 });
  const { id } = await params;
  const r = await getReceiptById(id);
  if (!r || r.status !== "ISSUED") return new Response("Not found", { status: 404 });
  const household = await db.receipt.findUnique({ where: { id }, select: { household: { select: { areaId: true } } } });
  const areas = user.role === "COLLECTOR" ? await assignedAreaIds(r.festivalId, user.id) : [];
  if (!household || !canViewArea(user, household.household.areaId, areas)) return new Response("Forbidden", { status: 403 });
  return receiptPdfResponse(r, new URL(_req.url).searchParams.get("inline") ? "inline" : "attachment");
}
