import Link from "next/link";
import { LogoMark } from "@/components/ui";

export default function Welcome() {
  return (
    <main style={{ minHeight: "100vh", background: "var(--forest)", display: "flex", flexDirection: "column" }}>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, padding: "48px 24px" }}>
        <div style={{ width: 200, height: 200, borderRadius: "50%", background: "var(--honey)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
          <LogoMark size={56} drop="#14402C" leaf="#F7F6F1" vein="#14402C" />
          <span style={{ font: "800 40px var(--display)", letterSpacing: "-0.03em", color: "#14402C" }}>asili</span>
        </div>
        <p style={{ color: "#fff", font: "700 24px/1.2 var(--display)", textAlign: "center" }}>Natural products.<br />From makers near you.</p>
      </div>
      <section style={{ background: "var(--cream)", borderRadius: "28px 28px 0 0", padding: "26px 20px 32px" }}>
        <div className="stack" style={{ maxWidth: 480, margin: "0 auto", gap: 12 }}>
          <h1 className="h2" style={{ fontSize: 22 }}>How will you use Asili?</h1>
          <Link href="/shop" className="card" style={{ background: "var(--forest)", color: "#fff", border: "none", padding: 16 }}>
            <strong style={{ fontSize: 16 }}>I&apos;m shopping</strong>
            <p className="small" style={{ color: "#CFE0D3" }}>Goat milk soap, sulphate-free shampoo, essential oils and more</p>
          </Link>
          <Link href="/makers" className="card" style={{ border: "1.5px solid var(--forest)", padding: 16 }}>
            <strong style={{ fontSize: 16 }}>I make natural products</strong>
            <p className="small muted">Get found by buyers and run your shop from your phone</p>
          </Link>
        </div>
      </section>
    </main>
  );
}
