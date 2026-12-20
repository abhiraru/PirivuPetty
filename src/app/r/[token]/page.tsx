import { notFound } from "next/navigation";
import { formatMoney, formatReceiptDate } from "@/modules/receipts/format";
import { isPublicLinkAvailable } from "@/modules/receipts/rules";
import { getReceiptByToken } from "@/modules/receipts/service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Receipt", robots: { index: false, follow: false } };

const MODE = { CASH: "Cash", CHEQUE: "Cheque", ONLINE: "Online" } as const;

/** The receipt a household opens from its private link. Light and print friendly whatever the phone's theme is. */
export default async function PublicReceipt({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const r = await getReceiptByToken(token);
  if (!r || !isPublicLinkAvailable(r.festivalStatus, r.status)) notFound();
  const s = r.snapshot;

  return (
    <main style={{ minHeight: "100vh", background: "#F6F7F5", color: "#14231F", padding: "16px 12px 40px" }}>
      <article aria-label={`Receipt ${r.number}`} style={{ maxWidth: 440, margin: "0 auto", background: "#fff", border: "1px solid #DDE4E0", borderRadius: 20, overflow: "hidden", boxShadow: "0 1px 3px rgba(20,35,31,0.06)" }}>
        <header style={{ background: "#0B3F42", color: "#fff", padding: "22px 22px 20px", borderBottom: "3px solid #F0A93B" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
            <h1 style={{ margin: 0, fontSize: 18, fontWeight: 800, lineHeight: 1.25 }}>{s.committee}</h1>
            <span style={{ color: "#F0A93B", fontWeight: 800, fontSize: 12, letterSpacing: "0.08em" }}>{s.title.toUpperCase()}</span>
          </div>
          <p style={{ margin: "4px 0 0", fontSize: 14, color: "#BFD9D4" }}>{s.festivalName}</p>
        </header>

        <div style={{ padding: 22, display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
            <div><p style={{ margin: 0, fontSize: 12, color: "#5B6B66" }}>Receipt no.</p><p style={{ margin: 0, fontWeight: 800 }}>{r.number}</p></div>
            <div style={{ textAlign: "right" }}><p style={{ margin: 0, fontSize: 12, color: "#5B6B66" }}>Date issued</p><p style={{ margin: 0, fontWeight: 800 }}>{formatReceiptDate(r.issuedAt)}</p></div>
          </div>

          <div>
            <p style={{ margin: 0, fontSize: 12, color: "#5B6B66" }}>Received with thanks from</p>
            <p style={{ margin: "2px 0 0", fontSize: 20, fontWeight: 800, lineHeight: 1.25 }}>{s.household.name}</p>
            <p style={{ margin: "2px 0 0", fontSize: 14, color: "#5B6B66" }}>{s.household.address}, {s.household.area}</p>
          </div>

          <section aria-label="Payments">
            <ul style={{ listStyle: "none", margin: 0, padding: 0, borderTop: "1px solid #E6ECE9" }}>
              {s.payments.map((p, i) => (
                <li key={i} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "12px 0", borderBottom: "1px solid #E6ECE9" }}>
                  <span>
                    <span style={{ display: "block", fontWeight: 600 }}>{formatReceiptDate(p.date)}</span>
                    <span style={{ display: "block", fontSize: 13, color: "#5B6B66", overflowWrap: "anywhere" }}>{MODE[p.mode]}{p.reference ? ` · ${p.reference}` : ""}</span>
                  </span>
                  <span style={{ fontWeight: 700, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{formatMoney(p.amountPaise)}</span>
                </li>
              ))}
            </ul>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0 0", fontSize: 14, color: "#5B6B66" }}><span>Promised</span><span style={{ fontVariantNumeric: "tabular-nums" }}>{formatMoney(s.pledgePaise)}</span></div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "8px 0 0" }}>
              <span style={{ fontWeight: 800 }}>Total received</span>
              <span style={{ fontSize: 26, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{formatMoney(s.totalPaise)}</span>
            </div>
          </section>

          <p style={{ margin: 0, alignSelf: "flex-start", border: "1.5px solid #17724F", background: "#DDF3E8", color: "#17724F", borderRadius: 8, padding: "5px 12px", fontWeight: 800, fontSize: 12, letterSpacing: "0.06em" }}>PAID IN FULL</p>

          <a href={`/r/${token}/pdf`} style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 52, borderRadius: 12, background: "#0B5B5E", color: "#fff", fontWeight: 800, fontSize: 16, textDecoration: "none" }}>Download PDF</a>

          <footer style={{ borderTop: "1px solid #E6ECE9", paddingTop: 14, fontSize: 13, color: "#4A5B56", lineHeight: 1.5 }}>
            <p style={{ margin: 0, color: "#14231F" }}>{s.thanks}</p>
            <p style={{ margin: "4px 0 0" }}>{s.footer}</p>
          </footer>
        </div>
      </article>
    </main>
  );
}
