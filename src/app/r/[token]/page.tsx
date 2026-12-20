import { notFound } from "next/navigation";
import { receiptFill } from "@/modules/receipts/fill";
import { FORM } from "@/modules/receipts/layout";
import { isPublicLinkAvailable } from "@/modules/receipts/rules";
import { getReceiptByToken } from "@/modules/receipts/service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Receipt", robots: { index: false, follow: false } };

const pct = (v: number, of: number) => `${(v / of) * 100}%`;
/** 1% of the form's width, as a CSS length inside the container, so text scales with the picture. */
const cqw = (px: number) => `${(px / FORM.w) * 100}cqw`;

/** The receipt a household opens from its private link: the committee's form with their details written on it. */
export default async function PublicReceipt({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const r = await getReceiptByToken(token);
  if (!r || !isPublicLinkAvailable(r.festivalStatus, r.status)) notFound();
  const f = receiptFill(r);

  const write = (text: string, b: { x: number; y: number; size: number; max?: number }, rotate = false) => (
    <span
      style={{
        position: "absolute",
        left: pct(b.x, FORM.w),
        top: pct(b.y - b.size * 0.95, FORM.h),
        fontSize: cqw(b.size),
        lineHeight: 1.1,
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
        maxWidth: b.max ? pct(b.max, FORM.w) : undefined,
        color: "#14235A",
        ...(rotate ? { transformOrigin: "0 0", transform: "rotate(-90deg)", top: pct(b.y, FORM.h), left: pct(b.x - b.size * 0.95, FORM.w) } : {}),
      }}
    >
      {text}
    </span>
  );

  return (
    <main style={{ minHeight: "100vh", background: "#F6F7F5", color: "#14231F", padding: "16px 8px 40px" }}>
      <article aria-label={`Receipt ${r.number}`} style={{ maxWidth: 760, margin: "0 auto" }}>
        <div style={{ position: "relative", containerType: "inline-size", aspectRatio: `${FORM.w} / ${FORM.h}`, boxShadow: "0 1px 6px rgba(20,35,31,0.18)", borderRadius: 6, overflow: "hidden" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- fixed form picture, positioned text on top */}
          <img src={FORM.src} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
          {write(f.number, FORM.number)}
          {write(f.date, FORM.date)}
          {write(f.from, FORM.from)}
          {write(f.address, FORM.address)}
          {write(f.words, FORM.words)}
          {write(f.reference, FORM.reference)}
          {write(f.remarks, FORM.remarks)}
          {write(f.amount, FORM.amount)}
          {write(f.donation, FORM.donation, true)}
          {(["CASH", "CHEQUE", "ONLINE"] as const).filter((m) => f.modes.has(m)).map((m) => (
            <span
              key={m}
              aria-label={`Paid by ${m.toLowerCase()}`}
              style={{ position: "absolute", left: pct(FORM.tick[m].x - FORM.tick.half * 1.2, FORM.w), top: pct(FORM.tick[m].y - FORM.tick.half * 1.6, FORM.h), fontSize: cqw(FORM.tick.half * 3), lineHeight: 1, color: "#14235A", fontWeight: 700 }}
            >
              ✓
            </span>
          ))}
        </div>
        <a href={`/r/${token}/pdf`} style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 52, marginTop: 16, borderRadius: 12, background: "#0B5B5E", color: "#fff", fontWeight: 800, fontSize: 16, textDecoration: "none" }}>
          Download PDF
        </a>
      </article>
    </main>
  );
}
