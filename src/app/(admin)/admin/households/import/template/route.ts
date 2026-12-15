import ExcelJS from "exceljs";
import { requireRole } from "@/lib/auth";
import { TEMPLATE_COLUMNS } from "@/modules/imports/parse";

export async function GET() {
  try {
    await requireRole("ADMIN");
  } catch {
    return new Response("Forbidden", { status: 403 });
  }
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Households");
  ws.addRow([...TEMPLATE_COLUMNS]);
  ws.getRow(1).font = { bold: true };
  // name, phone, address, area, amount (pledge), paid, payment method, reference, festival
  ws.addRow(["Ravi Kumar", "9876543210", "12 Temple Street", "North Street", 500, 500, "Cash", "", "Festival 2026-27"]);
  ws.addRow(["Meena Devi", "", "4 Lake Road", "North Street", 1000, 400, "Online", "TXN123456", "Festival 2026-27"]);
  ws.addRow(["Suresh", "", "7 Market Lane", "North Street", 300, 0, "", "", "Festival 2026-27"]);
  ws.addRow(["Lakshmi", "", "9 Market Lane", "North Street", 250, 250, "Cheque", "000123", "Festival 2026-27"]);
  ws.columns.forEach((c) => (c.width = 20));
  const buf = await wb.xlsx.writeBuffer();
  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="household-import-template.xlsx"',
    },
  });
}
