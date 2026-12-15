"use client";
// The frame around every admin page: checks the login, asks the database whether this person is an
// admin, and shows nothing else until it says yes. The check here only decides what to draw; the
// database refuses every admin action and read from anyone else regardless.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { admin, syncProblem } from "@/lib/admin";
import { store, storeMode } from "@/lib/maker-store";

interface Counts { pending: number; reports: number; recommendations: number; sync: number }
const AdminContext = createContext<{ counts: Counts | null; refreshCounts: () => Promise<void> }>({
  counts: null, refreshCounts: async () => {},
});
export const useAdminCounts = () => useContext(AdminContext);

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/queues", label: "To do", count: (c: Counts) => c.pending + c.reports + c.recommendations + c.sync },
  { href: "/admin/makers", label: "Makers" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/log", label: "Log" },
];

type Gate = "checking" | "no-db" | "login" | "denied" | "error" | "ok";

export function AdminShell({ children }: { children: ReactNode }) {
  const path = usePathname() ?? "";
  const router = useRouter();
  const [gate, setGate] = useState<Gate>("checking");
  const [phone, setPhone] = useState("");
  const [counts, setCounts] = useState<Counts | null>(null);
  const [open, setOpen] = useState(false);

  const refreshCounts = useCallback(async () => {
    const [makers, reports, recs] = await Promise.all([admin.makers(), admin.reports(), admin.recommendations()]);
    setCounts({
      pending: makers.filter((m) => m.status === "pending").length,
      reports: reports.filter((r) => r.status === "open" || r.status === "reviewing").length,
      recommendations: recs.filter((r) => r.status === "new").length,
      sync: makers.filter((m) => syncProblem(m)).length,
    });
  }, []);

  useEffect(() => {
    (async () => {
      if (storeMode !== "db") return setGate("no-db");
      const session = await store.getSession().catch(() => null);
      if (!session) return setGate("login");
      setPhone(session.phone);
      try {
        if (!(await admin.amI())) return setGate("denied");
        setGate("ok");
        await refreshCounts();
      } catch {
        setGate("error");
      }
    })();
  }, [refreshCounts]);

  useEffect(() => setOpen(false), [path]);

  if (gate !== "ok") {
    const text: Record<Exclude<Gate, "ok">, ReactNode> = {
      checking: "Checking your login",
      "no-db": "The admin pages need the database, which isn't connected in this version.",
      login: <>Log in first. <Link href="/login?next=/admin" style={{ color: "var(--forest)", fontWeight: 600 }}>Go to login</Link></>,
      denied: "This page is for Asili's admins. Your login doesn't have admin access.",
      error: "Couldn't reach the database. Try again in a minute.",
    };
    return (
      <div className="adm" style={{ display: "grid", placeItems: "center", padding: 24 }}>
        <p className="adm-panel adm-pad" role="status" style={{ maxWidth: 420 }}>{text[gate]}</p>
      </div>
    );
  }

  return (
    <AdminContext.Provider value={{ counts, refreshCounts }}>
      <div className="adm">
        <div className="adm-shell">
          <aside className={`adm-side${open ? " open" : ""}`}>
            <div className="adm-row" style={{ justifyContent: "space-between" }}>
              <div className="adm-brand">asili <span>Admin</span></div>
              <button className="adm-btn small adm-menu" aria-expanded={open} onClick={() => setOpen(!open)}>Menu</button>
            </div>
            <nav className="adm-nav" aria-label="Admin">
              {NAV.map((n) => {
                const current = n.href === "/admin" ? path === "/admin" : path.startsWith(n.href);
                const c = n.count && counts ? n.count(counts) : null;
                return (
                  <Link key={n.href} href={n.href} aria-current={current ? "page" : undefined}>
                    {n.label}
                    {c !== null && <span className={`adm-count${c > 0 ? " due" : ""}`}>{c}</span>}
                  </Link>
                );
              })}
            </nav>
            <div className="adm-side-foot">
              <span>{phone}</span>
              <Link href="/">Asili as a buyer</Link>
              <button onClick={async () => { await store.signOut(); router.push("/"); }}>Log out</button>
            </div>
          </aside>
          <main className="adm-main">{children}</main>
        </div>
      </div>
    </AdminContext.Provider>
  );
}

/** Load data for an admin page; `reload` after an action. Errors are shown in plain words. */
export function useAdminData<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const reload = useCallback(async () => {
    try { setData(await load()); setError(""); } catch (e) { setError(e instanceof Error ? e.message : "Couldn't load."); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { void reload(); }, [reload]);
  return { data, error, reload };
}

/** Run an admin action, then refresh; shows the database's own message if it refuses. */
export function useAction(after: () => Promise<void>) {
  const { refreshCounts } = useAdminCounts();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; err?: boolean } | null>(null);
  const run = async (fn: () => Promise<unknown>, done: string) => {
    setBusy(true); setMsg(null);
    try { await fn(); setMsg({ text: done }); await after(); await refreshCounts(); }
    catch (e) { setMsg({ text: e instanceof Error ? e.message : "That didn't work.", err: true }); }
    finally { setBusy(false); }
  };
  const Message = () => (msg ? <p className={`adm-msg${msg.err ? " err" : ""}`} role={msg.err ? "alert" : "status"}>{msg.text}</p> : null);
  return { busy, run, Message };
}

/** A button that asks for a reason first (lock a shop, hide a product). */
export function ReasonButton({ label, placeholder, onConfirm, busy, danger }: {
  label: string; placeholder: string; onConfirm: (reason: string) => void; busy?: boolean; danger?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  if (!open) return <button className={`adm-btn small${danger ? " danger" : ""}`} onClick={() => setOpen(true)} disabled={busy}>{label}</button>;
  return (
    <form className="adm-row" style={{ flexWrap: "nowrap", width: "100%" }}
      onSubmit={(e) => { e.preventDefault(); if (reason.trim().length >= 3) { onConfirm(reason.trim()); setOpen(false); setReason(""); } }}>
      <input type="text" autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder={placeholder}
        aria-label={`Reason: ${label}`} maxLength={300} style={{ flex: 1, minWidth: 140 }} />
      <button className={`adm-btn small${danger ? " danger" : ""}`} type="submit" disabled={busy || reason.trim().length < 3}>{label}</button>
      <button className="adm-btn small" type="button" onClick={() => setOpen(false)}>Cancel</button>
    </form>
  );
}
