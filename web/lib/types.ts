// Shared shapes. They mirror the database (supabase/migrations) so the sample data
// can be swapped for the real database without changing the pages.

export type Availability = "available" | "low" | "out" | "ask";

export interface Area {
  name: string;
  lat: number;
  lng: number;
}

export interface Category {
  slug: string;
  name: string;
}

export interface Concern {
  slug: string;
  name: string;
  synonyms: string[];
  /** Show a stronger "see a doctor" note for this concern. */
  seeDoctorNote: boolean;
}

export interface Maker {
  slug: string;
  businessName: string;
  tagline: string;
  area: string;
  /** Approximate point only, never an exact address. */
  lat: number;
  lng: number;
  whatsapp?: string;
  instagram?: string;
  websiteUrl?: string;
  brandColor: string;
  tillNumber?: string;
  verified: boolean;
  plan: "listing" | "pro";
}

export interface Product {
  id: string;
  makerSlug: string;
  category: string;
  name: string;
  description: string;
  howToUse: string;
  ingredients: string;
  freeFrom: string[];
  priceKes: number;
  availability: Availability;
  /** ISO date the maker last confirmed availability. */
  availabilityConfirmedAt: string;
  concerns: string[];
}

export interface SearchResult {
  product: Product;
  maker: Maker;
  distanceKm: number;
  matchedConcern?: Concern;
  score: number;
}
