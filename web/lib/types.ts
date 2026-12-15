// Shared shapes. They mirror the database (supabase/migrations) so the sample data
// can be swapped for the real database without changing the pages.

export type Availability = "available" | "low" | "out" | "ask";

export interface Area {
  name: string;
  city: string;
  lat: number;
  lng: number;
}

export interface Category {
  slug: string;
  name: string;
  /** Shown to buyers. Hidden categories stay listed (makers can still add and sync them). Default true. */
  shown?: boolean;
}

export interface Concern {
  slug: string;
  name: string;
  synonyms: string[];
  /** Show a stronger "see a doctor" note for this concern. */
  seeDoctorNote: boolean;
}

/** A pickup point or physical shop: a public place, shown at its real location. */
export interface MakerLocation {
  kind: "pickup" | "shop";
  name: string;
  address: string;
  area: string;
  lat: number;
  lng: number;
  hours?: string;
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
  /** Shown to buyers outside the maker's area too. */
  deliversCountrywide: boolean;
  locations?: MakerLocation[];
  /** Products come from the maker's own website (synced). */
  syncedFrom?: string;
  /** Listed for testing with the maker's OK; labelled in the app. */
  testListing?: boolean;
  /** sample = made-up demo maker; test = real business testing with us; live = after launch. */
  dataOrigin?: "sample" | "test" | "live";
}

export interface SizePrice {
  label: string;
  priceKes: number;
  inStock?: boolean;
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
  /** Highest size price, when sizes differ ("from KES X"). */
  priceMaxKes?: number;
  sizes?: string[];
  /** Each size's own price, when the maker or their website gives it (e.g. 15ml KES 1,000, 30ml KES 1,800). */
  sizePrices?: SizePrice[];
  imageUrl?: string;
  /** Asili's own small (lists) and large (product page) copies of the photo, when made (photos.ts). */
  photoSmall?: string;
  photoLarge?: string;
  /** Product page on the maker's own website. */
  sourceUrl?: string;
  availability: Availability;
  /** ISO date the maker last confirmed availability. */
  availabilityConfirmedAt: string;
  concerns: string[];
  /** false when the "helps with" list is Asili's guess from a website description, not the maker's own choice. */
  concernsFromMaker?: boolean;
}

export interface SearchResult {
  product: Product;
  maker: Maker;
  distanceKm: number;
  /** True when the maker is beyond the search radius but delivers countrywide. */
  farButDelivers?: boolean;
  /** The pickup point / shop that is nearest, when closer than the maker's area. */
  via?: MakerLocation;
  matchedConcern?: Concern;
  score: number;
}
