"use client";
// DEMO MODE: saves login, shop and products in this phone's browser only.
// It lets you test the maker flow before the real database is connected.
// When Supabase is connected, these functions are replaced by database calls
// with the same shapes (profiles, makers, products, product_concerns).
import type { Availability, MakerLocation, SizePrice } from "./types";

export interface DemoSession {
  phone: string;
  since: string;
}

export interface DemoShop {
  slug: string;
  businessName: string;
  tagline: string;
  area: string;
  whatsapp: string;
  makes: string[];
  website?: string;
  deliversCountrywide: boolean;
  locations?: MakerLocation[];
  /** "I'm responsible for my products and what my page says." */
  termsAcceptedAt: string;
  createdAt: string;
  /** Set by Asili: a new shop waits for a check ("pending"); a locked shop is "suspended". */
  status?: "unclaimed" | "pending" | "active" | "paused" | "suspended";
  /** Asili's reason, shown to the maker when the shop is locked. */
  statusNote?: string;
}

export interface DemoProduct {
  id: string;
  name: string;
  category: string;
  priceKes: number;
  priceMaxKes?: number;
  sizes?: string[];
  sizePrices?: SizePrice[];
  description: string;
  ingredients: string;
  freeFrom: string[];
  concerns: string[];
  availability: Availability;
  availabilityConfirmedAt: string;
  source: "manual" | "website";
  sourceUrl?: string;
  imageUrl?: string;
  /** Read from the maker's website and waiting for the maker's OK before buyers see it. */
  awaitingApproval?: boolean;
}

const KEYS = { session: "asili.demo.session", shop: "asili.demo.shop", products: "asili.demo.products", owner: "asili.demo.owner" };

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: demo just won't persist */
  }
}

export const demo = {
  getSession: () => read<DemoSession | null>(KEYS.session, null),
  signIn: (phone: string) => {
    // A different number on the same phone starts fresh: never show someone else's demo shop.
    const owner = read<string | null>(KEYS.owner, null);
    if (owner !== phone) {
      try {
        window.localStorage.removeItem(KEYS.shop);
        window.localStorage.removeItem(KEYS.products);
      } catch {
        /* ignore */
      }
    }
    write(KEYS.owner, phone);
    write(KEYS.session, { phone, since: new Date().toISOString() } satisfies DemoSession);
  },
  signOut: () => {
    try {
      window.localStorage.removeItem(KEYS.session);
    } catch {
      /* ignore */
    }
  },
  getShop: () => read<DemoShop | null>(KEYS.shop, null),
  saveShop: (shop: DemoShop) => write(KEYS.shop, shop),
  getProducts: () => read<DemoProduct[]>(KEYS.products, []),
  saveProducts: (products: DemoProduct[]) => write(KEYS.products, products),
  addProduct: (p: DemoProduct) => write(KEYS.products, [...read<DemoProduct[]>(KEYS.products, []), p]),
  addProducts: (ps: DemoProduct[]) => write(KEYS.products, [...read<DemoProduct[]>(KEYS.products, []), ...ps]),
  updateProduct: (p: DemoProduct) =>
    write(KEYS.products, read<DemoProduct[]>(KEYS.products, []).map((x) => (x.id === p.id ? p : x))),
  removeProduct: (id: string) =>
    write(KEYS.products, read<DemoProduct[]>(KEYS.products, []).filter((x) => x.id !== id)),
  setAvailability: (id: string, availability: Availability) =>
    write(
      KEYS.products,
      read<DemoProduct[]>(KEYS.products, []).map((p) =>
        p.id === id ? { ...p, availability, availabilityConfirmedAt: new Date().toISOString() } : p,
      ),
    ),
  confirmAll: () =>
    write(
      KEYS.products,
      read<DemoProduct[]>(KEYS.products, []).map((p) => ({ ...p, availabilityConfirmedAt: new Date().toISOString() })),
    ),
  reset: () => {
    try {
      Object.values(KEYS).forEach((k) => window.localStorage.removeItem(k));
    } catch {
      /* ignore */
    }
  },
};

export function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}
