export const metadata = { title: "Receipt not available", robots: { index: false, follow: false } };

/** Shown for an unknown link, a cancelled receipt, and a closed festival alike, so links cannot be probed. */
export default function NotAvailable() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#F6F7F5", color: "#14231F" }}>
      <div style={{ maxWidth: 380, textAlign: "center" }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>This receipt is not available</h1>
        <p style={{ marginTop: 10, color: "#4A5B56", lineHeight: 1.5 }}>The link may have expired, or the receipt may have been replaced. Please ask the committee member who sent it for a new one.</p>
      </div>
    </main>
  );
}
