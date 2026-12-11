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
  {
    slug: "double-c-products", businessName: "Double C Products", tagline: "Trusted skin & hair care products.",
    area: "Nairobi CBD", lat: -1.2838, lng: 36.8275, whatsapp: "254743379362", instagram: "double_c_products",
    websiteUrl: "https://doublecproducts.co.ke", brandColor: "#1E5B3F", verified: false, plan: "listing",
    deliversCountrywide: false, syncedFrom: "doublecproducts.co.ke", testListing: true,
    locations: [{ kind: "shop", name: "Double C Products · Starmall", address: "Starmall, Shop B11, 2nd Floor, Tom Mboya Street", area: "Nairobi CBD", lat: -1.2838, lng: 36.8275 }],
  },
  {
    slug: "julez-naturals", businessName: "Julez Naturals", tagline: "Organic solutions for radiant hair & skin.",
    area: "Nairobi CBD", lat: -1.284, lng: 36.825, whatsapp: "254716628279",
    websiteUrl: "https://www.juleznaturals.co.ke", brandColor: "#1E5B3F", verified: false, plan: "listing",
    deliversCountrywide: false, syncedFrom: "juleznaturals.co.ke", testListing: true,
    locations: [{ kind: "shop", name: "Julez Naturals · Mithoo Biashara Centre", address: "Mithoo Biashara Centre, 1st Floor, Shop F48, Moi Avenue", area: "Nairobi CBD", lat: -1.284, lng: 36.825, hours: "Mon–Sat 8am–7pm" }],
  },
  {
    slug: "organic-cravings", businessName: "Organic Cravings", tagline: "Natural oils, herbs & wellness products.",
    area: "Nairobi CBD", // town not published yet
    lat: -1.2864, lng: 36.8235, whatsapp: "254726216436", instagram: "organiccravingske",
    websiteUrl: "https://organiccravings.net", brandColor: "#1E5B3F", verified: false, plan: "listing",
    deliversCountrywide: true, syncedFrom: "organiccravings.net", testListing: true,
  },
  {
    slug: "mahogany-organics", businessName: "Mahogany Organics", tagline: "Chebe and natural hair care.",
    area: "Nairobi CBD", // town not published yet
    lat: -1.2864, lng: 36.8235, whatsapp: "254757689302",
    websiteUrl: "https://mahoganyorganicsafrica.com", brandColor: "#1E5B3F", verified: false, plan: "listing",
    deliversCountrywide: false, syncedFrom: "mahoganyorganicsafrica.com", testListing: true,
  },
];
