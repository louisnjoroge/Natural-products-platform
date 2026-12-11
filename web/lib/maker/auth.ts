// A maker's login, kept on this phone: phone code, Google/Facebook, adding a phone, logging out.
// Nothing here knows about shops; the shop code asks this module for the login key it needs.
import type { DemoSession } from "../demo-store";
import { safeNext } from "../safe-next";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export interface AuthRecord {
  phone: string;
  since: string;
  userId: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number; // ms
  signedOut?: boolean;
}
const AUTH_KEY = "asili.auth";

export function readAuth(): AuthRecord | null {
  try {
    const raw = window.localStorage.getItem(AUTH_KEY);
    return raw ? (JSON.parse(raw) as AuthRecord) : null;
  } catch {
    return null;
  }
}
export function writeAuth(a: AuthRecord | null) {
  try {
    if (a) window.localStorage.setItem(AUTH_KEY, JSON.stringify(a));
    else window.localStorage.removeItem(AUTH_KEY);
  } catch {
    /* storage blocked */
  }
}

/** Plain-language messages for the login errors makers can actually hit. */
/** step: "verify" = checking a code the maker typed; "send" = asking for a code; "other" = anything else. */
export function friendlyAuthError(msg: string, status = 0, step: "send" | "verify" | "other" = "verify"): string {
  if (/still being tested|invited test numbers/i.test(msg)) return "Asili is still being tested, so only invited test numbers can log in for now.";
  if (status === 429 || /rate limit|seconds|too many/i.test(msg)) return "Please wait a minute before asking for another code.";
  if (step === "verify" && /expired|invalid|token has|otp/i.test(msg)) return "That code doesn't match or has expired. Check it and try again.";
  if (step === "send" && /otp|sms|send/i.test(msg)) return "Couldn't send a code just now. Please try again in a minute.";
  if (step === "other" && (status === 401 || /jwt|expired|invalid.*token|refresh token/i.test(msg))) return "Your login has expired. Please log in again.";
  if (/phone.*(disabled|not enabled)|unsupported phone provider|sms provider/i.test(msg)) return "Phone login isn't switched on yet. Please try again shortly.";
  if (/manual linking/i.test(msg)) return "Connecting other logins isn't switched on yet. Please try again shortly.";
  if (/already (been )?registered|already exists|identity.*already|already linked/i.test(msg)) return "That login already belongs to another Asili account. Log in with it, or use a different one.";
  if (/provider is not enabled|unsupported provider/i.test(msg)) return "That login option isn't switched on yet.";
  return `Couldn't log in (${msg}).`;
}

interface TokenResponse { access_token: string; refresh_token: string; expires_in: number; user: { id: string } }

async function authCall(path: string, body: unknown): Promise<TokenResponse> {
  const res = await fetch(`${URL_}/auth/v1/${path}`, {
    method: "POST",
    headers: { apikey: KEY!, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = String(json.msg ?? json.message ?? json.error_description ?? res.status);
    throw new Error(friendlyAuthError(msg, res.status));
  }
  return json as TokenResponse;
}

function recordFrom(t: TokenResponse, phone: string, since: string): AuthRecord {
  return {
    phone, since, userId: t.user.id, accessToken: t.access_token, refreshToken: t.refresh_token,
    expiresAt: Date.now() + (t.expires_in - 60) * 1000,
  };
}

export type LoginProvider = "google" | "facebook";
export const PROVIDER_LABEL: Record<LoginProvider, string> = { google: "Google", facebook: "Facebook" };

async function authFetch<T>(path: string, init: { method?: string; body?: unknown; token?: string; step?: "send" | "verify" | "other" } = {}): Promise<T> {
  const res = await fetch(`${URL_}/auth/v1/${path}`, {
    method: init.method ?? "GET",
    headers: {
      apikey: KEY!,
      "Content-Type": "application/json",
      ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(friendlyAuthError(String(json.msg ?? json.message ?? json.error_description ?? res.status), res.status, init.step ?? "other"));
  return json as T;
}

interface AuthUser {
  id: string; phone?: string; email?: string; created_at?: string;
  identities?: { provider: string; identity_data?: { email?: string } }[];
}
/** What we show for "logged in as": the phone if there is one, else the email. */
function labelFor(u: AuthUser): string {
  if (u.phone) return u.phone.startsWith("+") ? u.phone : `+${u.phone}`;
  return u.email ?? "your account";
}

function callbackUrl(next: string): string {
  return `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext(next))}`;
}

/** Reads the tokens Supabase puts after "#" when coming back from Google/Facebook. */
export function parseAuthHash(hash: string): { accessToken: string; refreshToken: string; expiresIn: number } | { error: string } {
  const q = new URLSearchParams(hash.replace(/^#/, ""));
  const err = q.get("error_description") ?? q.get("error");
  if (err) return { error: err.replace(/\+/g, " ") };
  const accessToken = q.get("access_token"), refreshToken = q.get("refresh_token");
  if (!accessToken || !refreshToken) return { error: "The login didn't finish." };
  return { accessToken, refreshToken, expiresIn: Number(q.get("expires_in") ?? 3600) };
}

/** A valid login key, refreshed if needed; clears the login on this phone if it has expired. */
export async function accessToken(): Promise<string> {
  const a = readAuth();
  if (!a || a.signedOut) throw new Error("Please log in again.");
  if (Date.now() < a.expiresAt) return a.accessToken;
  let t: TokenResponse;
  try {
    t = await authCall("token?grant_type=refresh_token", { refresh_token: a.refreshToken });
  } catch (e) {
    if (e instanceof TypeError) throw new Error("Couldn't reach Asili. Check your connection and try again.");
    // The login has expired or was ended elsewhere: clear it on this phone too.
    writeAuth({ ...a, accessToken: "", refreshToken: "", signedOut: true });
    loginChanged();
    throw new Error("Your login has expired. Please log in again.");
  }
  const next = { ...recordFrom(t, a.phone, a.since) };
  writeAuth(next);
  return next.accessToken;
}

/** Headers that prove to Asili's own server that a maker is logged in (website import). */
export async function importAuthHeaders(): Promise<Record<string, string>> {
  if (!URL_ || !KEY) return {};
  try {
    return { Authorization: `Bearer ${await accessToken()}` };
  } catch {
    return {};
  }
}


// Other parts (the shop cache) are told when the login changes, without this module knowing them.
const listeners = new Set<() => void>();
export function onLoginChange(fn: () => void) { listeners.add(fn); }
function loginChanged() { listeners.forEach((fn) => fn()); }

/** Forget the login on this phone (after deleting the account or the test shop). */
export function forgetLogin() { writeAuth(null); loginChanged(); }

/** Who is logged in (null when logged out). */
export function currentUserId(): string | null {
  const a = readAuth();
  return a && !a.signedOut ? a.userId : null;
}

/** Logging in and out, with the database connected. */
export const dbAuth = {
  async getSession(): Promise<DemoSession | null> {
    const a = readAuth();
    return a && !a.signedOut ? { phone: a.phone, since: a.since } : null;
  },
  async sendCode(phone: string) {
    const res = await fetch(`${URL_}/auth/v1/otp`, {
      method: "POST",
      headers: { apikey: KEY!, "Content-Type": "application/json" },
      body: JSON.stringify({ phone, create_user: true }),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      throw new Error(friendlyAuthError(String(j.msg ?? j.message ?? j.error_description ?? res.status), res.status, "send"));
    }
  },
  async verifyCode(phone: string, code: string) {
    const t = await authCall("verify", { type: "sms", phone, token: code });
    const prev = readAuth();
    writeAuth(recordFrom(t, phone, prev?.userId === t.user.id ? prev.since : new Date().toISOString()));
    loginChanged();
  },
  async loginOptions(): Promise<LoginProvider[]> {
    try {
      const s = await authFetch<{ external?: Record<string, boolean> }>("settings");
      return (["google", "facebook"] as LoginProvider[]).filter((p) => s.external?.[p]);
    } catch {
      return [];
    }
  },
  providerLoginUrl(provider: LoginProvider, next: string): string {
    const scopes = provider === "facebook" ? "&scopes=email" : "";
    return `${URL_}/auth/v1/authorize?provider=${provider}&redirect_to=${encodeURIComponent(callbackUrl(next))}${scopes}`;
  },
  async finishProviderLogin(hash: string) {
    const r = parseAuthHash(hash);
    if ("error" in r) throw new Error(friendlyAuthError(r.error));
    const u = await authFetch<AuthUser>("user", { token: r.accessToken });
    const prev = readAuth();
    writeAuth({
      phone: labelFor(u), since: prev?.userId === u.id ? prev.since : new Date().toISOString(), userId: u.id,
      accessToken: r.accessToken, refreshToken: r.refreshToken, expiresAt: Date.now() + (r.expiresIn - 60) * 1000,
    });
    loginChanged();
  },
  async loginMethods(): Promise<{ phone: string | null; providers: LoginProvider[]; email: string | null }> {
    const u = await authFetch<AuthUser>("user", { token: await accessToken() });
    const providers = (u.identities ?? []).map((i) => i.provider).filter((p): p is LoginProvider => p === "google" || p === "facebook");
    return { phone: u.phone ? labelFor({ ...u, email: undefined }) : null, providers, email: u.email || null };
  },
  async connectProviderUrl(provider: LoginProvider, next: string): Promise<string> {
    const scopes = provider === "facebook" ? "&scopes=email" : "";
    const r = await authFetch<{ url: string }>(
      `user/identities/authorize?provider=${provider}&skip_http_redirect=true&redirect_to=${encodeURIComponent(callbackUrl(next))}${scopes}`,
      { token: await accessToken() },
    );
    return r.url;
  },
  async addPhoneSendCode(phone: string) {
    await authFetch("user", { method: "PUT", body: { phone }, token: await accessToken(), step: "send" });
  },
  async addPhoneConfirm(phone: string, code: string) {
    const t = await authCall("verify", { type: "phone_change", phone, token: code });
    const prev = readAuth();
    writeAuth(recordFrom(t, phone, prev?.since ?? new Date().toISOString()));
  },
  async signOut() {
    const a = readAuth();
    if (a?.accessToken && !a.signedOut) {
      await fetch(`${URL_}/auth/v1/logout?scope=local`, {
        method: "POST", headers: { apikey: KEY!, Authorization: `Bearer ${a.accessToken}` },
      }).catch(() => undefined); // offline: the keys are still forgotten below
    }
    if (a) writeAuth({ ...a, accessToken: "", refreshToken: "", signedOut: true }); // keeps only "member since"
    loginChanged();
  },
};
