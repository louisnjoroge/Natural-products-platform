"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DemoBanner, useDemo } from "@/components/demo";
import { Pill } from "@/components/ui";
import { getCategories, getConcerns } from "@/lib/data";
import { newId } from "@/lib/demo-store";
import { importAuthHeaders, store } from "@/lib/maker-store";
import { kes, priceLabel } from "@/lib/format";
import type { ImportReviewItem } from "@/lib/importers/core";

type Item = ImportReviewItem & { include: boolean; useSuggestion: boolean };
const on = { background: "var(--forest)", color: "#fff", borderColor: "var(--forest)" };
const REASONS: Record<string, string> = {
  bad_url: "That doesn't look like a website address. Try something like www.yourshop.co.ke.",
  unsupported: "We couldn't read products from this site automatically. You can add them by hand, or use the listing helper.",
  unreachable: "We couldn't reach the site just now. Check the address and try again.",
  no_consent: "Please tick the box to give permission first.",
  login: "Please log in again, then try once more.",
};

export default function ImportFromWebsite() {
  const router = useRouter();
  const { ready, session, shop } = useDemo();
  const [url, setUrl] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [site, setSite] = useState("");
  const [partial, setPartial] = useState(false);
  const [items, setItems] = useState<Item[] | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (!session) router.replace("/login?next=/sell/import");
    else if (!shop) router.replace("/sell/start");
    else if (shop.website && !url) setUrl(shop.website);
  }, [ready, session, shop, router, url]);

  if (!ready || !session || !shop) return <main className="page"><p className="muted">Loading…</p></main>;

  const categories = getCategories();
  const concerns = getConcerns();
  const update = (i: number, patch: Partial<Item>) => setItems((list) => list && list.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  const chosen = items?.filter((i) => i.include) ?? [];

  async function scan() {
    setError("");
    if (!consent) return setError(REASONS.no_consent);
    setBusy(true);
    try {
      const res = await fetch("/api/import", {
        method: "POST", headers: { "content-type": "application/json", ...(await importAuthHeaders()) }, body: JSON.stringify({ url, consent: true }),
      });
      const data = await res.json();
      if (!data.ok) return setError(REASONS[data.reason] ?? REASONS.unreachable);
      setSite(data.site);
      setPartial(data.complete === false);
      setItems((data.products as ImportReviewItem[]).map((p) => ({ ...p, include: p.inStock, useSuggestion: false })));
    } catch {
      setError(REASONS.unreachable);
    } finally {
      setBusy(false);
    }
  }

  async function addToShop() {
    const now = new Date().toISOString();
    setBusy(true);
    setError("");
    try {
    await store.addProducts(
      chosen.map((p) => ({
        id: newId(),
        name: p.name,
        category: p.category,
        priceKes: p.priceKes,
        priceMaxKes: p.priceMaxKes,
        sizes: p.sizes,
        sizePrices: p.sizePrices,
        description: p.useSuggestion && p.suggestedDescription ? p.suggestedDescription : p.description,
        ingredients: p.ingredients ?? "",
        freeFrom: [],
        concerns: p.concerns,
        availability: p.inStock ? "available" : "out",
        availabilityConfirmedAt: now,
        source: "website",
        sourceUrl: p.url,
        imageUrl: p.imageUrl,
      })),
    );
    router.push("/sell");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <Link href="/sell" className="tiny">← My shop</Link>
      <h1 className="h1" style={{ fontSize: 26 }}>Bring in your products</h1>
      <DemoBanner />

      {!items && (
        <div className="stack" style={{ gap: 14 }}>
          <label className="field">Your website or online shop<input inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="www.yourshop.co.ke" /></label>
          <div className="card stack small" style={{ gap: 8 }}>
            <strong className="tiny" style={{ color: "var(--forest)", letterSpacing: ".5px" }}>WITH YOUR PERMISSION, ASILI WILL</strong>
            <span>· Read your products: names, photos, prices, sizes and ingredients</span>
            <span>· Let you choose what shows on Asili before anything goes live</span>
            <span>· Link back to your site so buyers can order there too</span>
            <span className="tiny">We never change your website, and you can disconnect anytime.</span>
          </div>
          <label className="row small" style={{ alignItems: "flex-start" }}>
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ marginTop: 3 }} />
            <span>This is my website (or I have the owner&apos;s OK), and I allow Asili to read its products.</span>
          </label>
          {error && <p className="small" style={{ color: "var(--out)" }} role="alert">{error}</p>}
          <button className="btn primary block" onClick={scan} disabled={busy || !url.trim()}>{busy ? "Reading your site…" : "Scan my site"}</button>
          <p className="tiny">Works with most online shops. If yours can&apos;t be read, you can still add products by hand.</p>
        </div>
      )}

      {items && (
        <div className="stack" style={{ gap: 12 }}>
          <div className="note green small">Found <strong>{items.length} products</strong> on {site}. Choose what to show on Asili. Everything stays editable later.</div>
          {partial && <div className="note small">Part of your site didn't answer, so some products may be missing. You can add these now and try again later for the rest.</div>}
          <div className="row between">
            <button className="btn secondary" style={{ minHeight: 36, fontSize: 13 }} onClick={() => setItems(items.map((i) => ({ ...i, include: true })))}>Select all</button>
            <button className="btn secondary" style={{ minHeight: 36, fontSize: 13 }} onClick={() => setItems(items.map((i) => ({ ...i, include: false })))}>Select none</button>
          </div>
          {items.map((p, i) => (
            <div key={p.externalId} className="card stack" style={{ gap: 8, opacity: p.include ? 1 : 0.6 }}>
              <label className="row" style={{ alignItems: "flex-start" }}>
                <input type="checkbox" checked={p.include} onChange={(e) => update(i, { include: e.target.checked })} style={{ marginTop: 3 }} aria-label={`Include ${p.name}`} />
                <span className="stack" style={{ gap: 2, flex: 1 }}>
                  <strong className="small">{p.name}</strong>
                  <span className="tiny">{p.sizePrices?.length ? p.sizePrices.map((s) => `${s.label} ${kes(s.priceKes)}`).join(" · ") : `${priceLabel(p)}${p.sizes.length ? ` · ${p.sizes.join(", ")}` : ""}`}</span>
                </span>
                <Pill a={p.inStock ? "available" : "out"} />
              </label>
              {p.include && (
                <>
                  <label className="tiny row">Category
                    <select className="select" style={{ height: 34 }} value={p.category} onChange={(e) => update(i, { category: e.target.value })}>
                      {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                    </select>
                  </label>
                  <div className="stack" style={{ gap: 6 }}>
                    <span className="tiny">Buyers searching these will find it:</span>
                    <div className="row wrap">
                      {p.concerns.map((slug) => (
                        <button key={slug} type="button" className="chip" style={{ padding: "5px 10px", fontSize: 12, ...on }} aria-label={`Remove ${concerns.find((c) => c.slug === slug)?.name}`}
                          onClick={() => update(i, { concerns: p.concerns.filter((x) => x !== slug) })}>{concerns.find((c) => c.slug === slug)?.name} ×</button>
                      ))}
                      <select className="select" style={{ height: 32, fontSize: 12 }} value="" aria-label="Add a concern"
                        onChange={(e) => e.target.value && update(i, { concerns: [...p.concerns, e.target.value] })}>
                        <option value="">+ Add</option>
                        {concerns.filter((c) => !p.concerns.includes(c.slug)).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                      </select>
                    </div>
                  </div>
                  {p.suggestedDescription && (
                    <div className="note green small stack" style={{ gap: 6 }}>
                      <span>Tip: buyers often trust &ldquo;helps with&rdquo; more than words like &ldquo;{p.claims[0]}&rdquo;. Your wording is fine to keep; it&apos;s your call.</span>
                      <label className="row"><input type="checkbox" checked={p.useSuggestion} onChange={(e) => update(i, { useSuggestion: e.target.checked })} /> Use this on Asili instead:</label>
                      <em className="tiny">&ldquo;{p.suggestedDescription}&rdquo;</em>
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
          <button className="btn primary block" onClick={addToShop} disabled={!chosen.length}>Add {chosen.length} product{chosen.length === 1 ? "" : "s"} to my shop</button>
          <button className="btn secondary block" onClick={() => setItems(null)}>Start again</button>
        </div>
      )}
    </main>
  );
}
