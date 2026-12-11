// What every maker page can ask for, whether the database is connected or not. Both versions
// (database and local demo) must match this exactly; the type check fails if one falls behind.
import type { DemoProduct, DemoSession, DemoShop } from "../demo-store";
import type { Availability, MakerLocation } from "../types";
import type { LoginProvider } from "./auth";

export interface MakerStore {
  // Login
  getSession(): Promise<DemoSession | null>;
  sendCode(phone: string): Promise<void>;
  verifyCode(phone: string, code: string): Promise<void>;
  loginOptions(): Promise<LoginProvider[]>;
  providerLoginUrl(provider: LoginProvider, next: string): string;
  finishProviderLogin(hash: string): Promise<void>;
  loginMethods(): Promise<{ phone: string | null; providers: LoginProvider[]; email: string | null }>;
  connectProviderUrl(provider: LoginProvider, next: string): Promise<string>;
  addPhoneSendCode(phone: string): Promise<void>;
  addPhoneConfirm(phone: string, code: string): Promise<void>;
  signOut(): Promise<void>;
  // Shop
  getShop(): Promise<DemoShop | null>;
  createShop(s: Omit<DemoShop, "slug" | "createdAt">): Promise<DemoShop>;
  saveLocations(locations: MakerLocation[]): Promise<void>;
  getProducts(): Promise<DemoProduct[]>;
  addProducts(ps: DemoProduct[]): Promise<void>;
  addProduct(p: DemoProduct): Promise<void>;
  updateProduct(p: DemoProduct): Promise<void>;
  removeProduct(productId: string): Promise<void>;
  approveProduct(productId: string): Promise<void>;
  setAvailability(productId: string, availability: Availability): Promise<void>;
  confirmAll(): Promise<void>;
  reset(): Promise<void>;
  deleteAccount(): Promise<void>;
}
