"use client";
// Where a maker's login, shop, products and pickup points live. Every maker page imports from here.
//
//  - lib/maker/auth.ts   logging in and out (phone code, Google/Facebook, adding a phone)
//  - lib/maker/shop.ts   the shop, products and pickup points in the database
//  - lib/maker/local.ts  the same, saved only in this browser, when no database is connected
//  - lib/maker/types.ts  what both versions must offer (checked by the type check)
//
// The database enforces the rules (one shop per maker, only your own data, protected fields), so
// nothing here can give a maker more than their own shop.
import { dbAuth } from "./maker/auth";
import { localStore } from "./maker/local";
import { dbShop } from "./maker/shop";
import type { MakerStore } from "./maker/types";

export type { DemoProduct as MakerProduct, DemoSession as MakerSession, DemoShop as MakerShop } from "./demo-store";
export { friendlyAuthError, importAuthHeaders, parseAuthHash, PROVIDER_LABEL, type LoginProvider } from "./maker/auth";
export type { MakerStore } from "./maker/types";

const connected = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
export const storeMode: "db" | "local" = connected ? "db" : "local";

const dbStore = { ...dbAuth, ...dbShop } satisfies MakerStore;
export const store: MakerStore = storeMode === "db" ? dbStore : localStore;
