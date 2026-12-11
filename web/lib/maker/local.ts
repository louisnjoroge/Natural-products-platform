// Local mode (no database, e.g. development): the browser-only demo behind the same interface.
import { demo, type DemoProduct, type DemoShop } from "../demo-store";
import { DEMO_CODE } from "../rules";
import type { Availability, MakerLocation } from "../types";
import type { LoginProvider } from "./auth";
import type { MakerStore } from "./types";

export const localStore = {
  getSession: async () => demo.getSession(),
  sendCode: async (_phone: string) => {},
  verifyCode: async (phone: string, code: string) => {
    if (code.trim() !== DEMO_CODE) throw new Error("That code doesn't match. Check it and try again.");
    demo.signIn(phone);
  },
  loginOptions: async (): Promise<LoginProvider[]> => [],
  providerLoginUrl: () => "/login",
  finishProviderLogin: async () => { throw new Error("Not available in demo mode."); },
  loginMethods: async () => ({ phone: demo.getSession()?.phone ?? null, providers: [] as LoginProvider[], email: null }),
  connectProviderUrl: async () => { throw new Error("Not available in demo mode."); },
  addPhoneSendCode: async () => { throw new Error("Not available in demo mode."); },
  addPhoneConfirm: async () => { throw new Error("Not available in demo mode."); },
  signOut: async () => demo.signOut(),
  getShop: async () => demo.getShop(),
  createShop: async (s: Omit<DemoShop, "slug" | "createdAt">, slug = s.businessName.toLowerCase().replace(/[^a-z0-9]+/g, "-")) => {
    const shop = { ...s, slug, createdAt: new Date().toISOString() };
    demo.saveShop(shop);
    return shop;
  },
  saveLocations: async (locations: MakerLocation[]) => {
    const shop = demo.getShop();
    if (shop) demo.saveShop({ ...shop, locations });
  },
  getProducts: async () => demo.getProducts(),
  addProducts: async (ps: DemoProduct[]) => demo.addProducts(ps),
  addProduct: async (p: DemoProduct) => demo.addProduct(p),
  setAvailability: async (id: string, a: Availability) => demo.setAvailability(id, a),
  confirmAll: async () => demo.confirmAll(),
  reset: async () => demo.reset(),
  updateProduct: async (p: DemoProduct) => demo.updateProduct(p),
  approveProduct: async (id: string) => {
    const p = demo.getProducts().find((x) => x.id === id);
    if (p) demo.updateProduct({ ...p, awaitingApproval: undefined });
  },
  removeProduct: async (id: string) => demo.removeProduct(id),
  deleteAccount: async () => demo.reset(),
} satisfies MakerStore;
