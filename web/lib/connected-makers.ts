// Makers whose products come straight from their own website (synced).
// Listed for testing with the maker's OK; they are labelled "Test listing" in the app.
import type { Maker } from "./types";

export const CONNECTED_MAKERS: Maker[] = [
  {
    slug: "mugzies-naturals",
    businessName: "Mugzie's Naturals",
    tagline: "Rooted in ancestral wisdom, made for you.",
    area: "Nakuru",
    lat: -0.3,
    lng: 36.075,
    whatsapp: "254722283289",
    instagram: "mugziesnaturals",
    websiteUrl: "https://mugziesnaturals.co.ke",
    brandColor: "#7A4E2D",
    verified: false,
    plan: "listing",
    deliversCountrywide: true,
    syncedFrom: "mugziesnaturals.co.ke",
    testListing: true,
  },
  {
    slug: "liafro",
    businessName: "Liafro",
    tagline: "Handcrafted in small batches in Nairobi.",
    area: "Kilimani",
    lat: -1.2925,
    lng: 36.7875,
    whatsapp: "254727412877",
    instagram: "liafroproducts",
    websiteUrl: "https://liafro.com",
    brandColor: "#A4652A",
    verified: false,
    plan: "listing",
    deliversCountrywide: true, // flat-rate shipping within Kenya (their shipping policy)
    syncedFrom: "liafro.com",
    testListing: true,
    // Pop-up shops listed on their website. Hours not published yet.
    locations: [
      { kind: "shop", name: "Liafro pop-up · Village Market", address: "Village Market, Ground Floor, Old Wing", area: "Gigiri", lat: -1.2297, lng: 36.8045 },
      { kind: "shop", name: "Liafro pop-up · Yaya Centre", address: "Yaya Centre, 2nd Floor", area: "Kilimani", lat: -1.2925, lng: 36.7875 },
    ],
  },
  {
    slug: "bahari-coconut",
    businessName: "Bahari Coconut",
    tagline: "Cold-pressed coconut oil, shea butter, soaps and baby care.",
    area: "Nairobi CBD", // their site says Nairobi only; no pickup point published yet
    lat: -1.2864,
    lng: 36.8235,
    whatsapp: "254733265139",
    instagram: "baharicoconut",
    websiteUrl: "https://baharicoconut.co.ke",
    brandColor: "#1E5B3F", // no brand colour published: Asili green
    verified: false,
    plan: "listing",
    deliversCountrywide: true, // "across Kenya", fee set by their customer care (shipping policy)
    syncedFrom: "baharicoconut.co.ke",
    testListing: true,
  },
];
