// Sample data, the same as supabase/seed.sql. All makers, products and prices are made up.
import type { Area, Category, Concern, Maker, Product } from "./types";

export const AREAS: Area[] = [
  { name: "Kilimani", city: "Nairobi", lat: -1.2895, lng: 36.785 },
  { name: "Ngong Road", city: "Nairobi", lat: -1.3005, lng: 36.7725 },
  { name: "Lavington", city: "Nairobi", lat: -1.278, lng: 36.769 },
  { name: "Kileleshwa", city: "Nairobi", lat: -1.281, lng: 36.783 },
  { name: "Westlands", city: "Nairobi", lat: -1.2665, lng: 36.804 },
  { name: "Gigiri", city: "Nairobi", lat: -1.2335, lng: 36.8045 },
  { name: "Karen", city: "Nairobi", lat: -1.319, lng: 36.709 },
  { name: "Ruaka", city: "Kiambu", lat: -1.2075, lng: 36.778 },
  { name: "Thika", city: "Kiambu", lat: -1.0333, lng: 37.0693 },
  { name: "Nakuru", city: "Nakuru", lat: -0.3031, lng: 36.08 },
  { name: "Naivasha", city: "Nakuru", lat: -0.7167, lng: 36.4333 },
  { name: "Nyeri", city: "Nyeri", lat: -0.4201, lng: 36.9476 },
  { name: "Eldoret", city: "Uasin Gishu", lat: 0.5143, lng: 35.2698 },
  { name: "Kisumu", city: "Kisumu", lat: -0.0917, lng: 34.768 },
  { name: "Mombasa", city: "Mombasa", lat: -4.0435, lng: 39.6682 },
  { name: "Machakos", city: "Machakos", lat: -1.5177, lng: 37.2634 },
  { name: "Nairobi CBD", city: "Nairobi", lat: -1.2864, lng: 36.8235 },
];

export const CATEGORIES: Category[] = [
  { slug: "soaps", name: "Soaps" },
  { slug: "hair-care", name: "Hair care" },
  { slug: "butters-creams", name: "Butters & creams" },
  { slug: "herbal-teas", name: "Herbal teas", shown: false },
  { slug: "oils", name: "Oils" },
  { slug: "essential-oils", name: "Essential oils" },
  { slug: "face", name: "Face care" },
  { slug: "lips", name: "Lips" },
  { slug: "beard", name: "Beard care" },
  { slug: "bath", name: "Bath & body" },
  { slug: "gift-sets", name: "Gift sets", shown: false },
  { slug: "candles", name: "Candles & home scents", shown: false },
  { slug: "snacks", name: "Snacks", shown: false },
  { slug: "accessories", name: "Accessories", shown: false },
  { slug: "supplements", name: "Wellness & supplements", shown: false }, // taken by mouth: listed, not shown
];

export const CONCERNS: Concern[] = [
  { slug: "dry-itchy-scalp", name: "Dry, itchy scalp", synonyms: ["itchy scalp", "dry scalp", "flaky scalp", "scalp itch", "kichwa kuwasha", "mba"], seeDoctorNote: false },
  { slug: "dandruff", name: "Dandruff", synonyms: ["dandruff", "flakes", "mba"], seeDoctorNote: false },
  { slug: "thinning-edges", name: "Thinning edges", synonyms: ["thinning edges", "edges", "bald edges", "receding hairline", "hair loss"], seeDoctorNote: true },
  { slug: "slow-hair-growth", name: "Slow hair growth", synonyms: ["hair growth", "grow hair", "hair not growing", "nywele kukua"], seeDoctorNote: false },
  { slug: "hair-breakage", name: "Hair breakage", synonyms: ["breakage", "hair breaking", "brittle hair", "split ends"], seeDoctorNote: false },
  { slug: "very-dry-skin", name: "Very dry skin", synonyms: ["dry skin", "ashy skin", "rough skin", "ngozi kavu", "cracked skin"], seeDoctorNote: false },
  { slug: "dark-spots", name: "Dark spots", synonyms: ["dark spots", "dark marks", "hyperpigmentation", "uneven skin tone"], seeDoctorNote: false },
  { slug: "acne-prone-skin", name: "Acne-prone skin", synonyms: ["acne", "pimples", "breakouts", "chunusi"], seeDoctorNote: true },
  { slug: "eczema-prone-skin", name: "Eczema-prone skin", synonyms: ["eczema", "rash", "itchy skin"], seeDoctorNote: true },
  { slug: "sensitive-skin", name: "Sensitive skin", synonyms: ["sensitive skin", "irritation", "reacts easily"], seeDoctorNote: false },
  { slug: "cracked-heels", name: "Cracked heels", synonyms: ["cracked heels", "dry feet", "miguu kupasuka"], seeDoctorNote: false },
  { slug: "stress-sleep", name: "Stress & sleep", synonyms: ["stress relief", "sleep", "relaxing", "relaxation", "can't sleep", "anxiety", "usingizi"], seeDoctorNote: false },
  { slug: "stretch-marks", name: "Stretch marks", synonyms: ["stretch marks", "stretchmarks", "pregnancy belly", "tummy butter", "michirizi"], seeDoctorNote: false },
  { slug: "chapped-lips", name: "Chapped lips", synonyms: ["chapped lips", "dry lips", "cracked lips", "lips kupasuka"], seeDoctorNote: false },
  { slug: "razor-bumps", name: "Razor bumps", synonyms: ["razor bumps", "shaving bumps", "ingrown hairs", "razor burn", "beard itch"], seeDoctorNote: false },
  { slug: "body-odour", name: "Body odour", synonyms: ["body odour", "body odor", "sweat smell", "deodorant", "underarm smell"], seeDoctorNote: false },
];

function near(area: string, dlat: number, dlng: number) {
  const a = AREAS.find((x) => x.name === area)!;
  return { area, lat: a.lat + dlat, lng: a.lng + dlng };
}

export const MAKERS: Maker[] = [
  { slug: "veras-botanicals", businessName: "Vera's Botanicals", tagline: "Small-batch soaps and butters, made in Kilimani.", ...near("Kilimani", 0.002, -0.001), whatsapp: "254700000001", instagram: "verasbotanicals", websiteUrl: "https://verasbotanicals.example", brandColor: "#5B2654", tillNumber: "000001", verified: false, dataOrigin: "sample", plan: "pro", deliversCountrywide: false,
    locations: [{ kind: "pickup", name: "Kilimani pickup point", address: "Argwings Kodhek Road, near the roundabout", area: "Kilimani", lat: -1.2921, lng: 36.7861, hours: "Mon–Sat 10am–6pm" }] },
  { slug: "wendys-naturals", businessName: "Wendy's Naturals", tagline: "Gentle soaps for sensitive skin.", ...near("Ngong Road", -0.001, 0.002), whatsapp: "254700000002", instagram: "wendysnaturals", brandColor: "#C9772B", tillNumber: "000002", verified: false, dataOrigin: "sample", plan: "listing", deliversCountrywide: false },
  { slug: "amani-soapworks", businessName: "Amani Soapworks", tagline: "Charcoal and clay soaps.", ...near("Kileleshwa", 0.001, 0.001), whatsapp: "254700000003", instagram: "amanisoapworks", brandColor: "#6B2E63", tillNumber: "000003", verified: false, dataOrigin: "sample", plan: "listing", deliversCountrywide: false },
  { slug: "kito-organics", businessName: "Kito Organics", tagline: "Herbal teas and hair oils.", ...near("Westlands", -0.002, 0.001), whatsapp: "254700000004", instagram: "kitoorganics", brandColor: "#4F4A1E", tillNumber: "000004", verified: false, dataOrigin: "sample", plan: "pro", deliversCountrywide: false },
  { slug: "mama-wanjiku-naturals", businessName: "Mama Wanjiku Naturals", tagline: "Traditional hair and scalp oils.", ...near("Lavington", 0.001, -0.002), whatsapp: "254700000005", instagram: "mamawanjikunaturals", brandColor: "#1E5B3F", tillNumber: "000005", verified: false, dataOrigin: "sample", plan: "listing", deliversCountrywide: false,
    locations: [{ kind: "shop", name: "Mama Wanjiku shop", address: "Westlands, Ring Road (ground floor)", area: "Westlands", lat: -1.266, lng: 36.8031, hours: "Mon–Sun 9am–7pm" }] },
  { slug: "rift-valley-botanicals", businessName: "Rift Valley Botanicals", tagline: "Whipped butters and balms from Nakuru. Delivers countrywide.", ...near("Nakuru", 0.002, 0.001), whatsapp: "254700000006", instagram: "riftvalleybotanicals", brandColor: "#8A5A2B", tillNumber: "000006", verified: false, dataOrigin: "sample", plan: "pro", deliversCountrywide: true },
];

/** Circles: makers who cover each other's sold-out items (all members accepted). */
export const CIRCLES: string[][] = [["veras-botanicals", "wendys-naturals", "amani-soapworks"]];

const today = new Date().toISOString();

export const PRODUCTS: Product[] = [
  { id: "goat-milk-honey-bar", makerSlug: "veras-botanicals", category: "soaps", name: "Goat Milk & Honey Bar", description: "Cold-process bar with fresh goat milk and raw honey.", howToUse: "Lather and rinse.", ingredients: "Goat milk, raw honey, shea butter, coconut oil", freeFrom: ["paraben-free", "sulphate-free"], priceKes: 550, availability: "out", availabilityConfirmedAt: today, concerns: ["very-dry-skin"] },
  { id: "lavender-body-butter", makerSlug: "veras-botanicals", category: "butters-creams", name: "Lavender Body Butter", description: "Whipped shea butter with lavender.", howToUse: "Apply to damp skin.", ingredients: "Shea butter, lavender oil, coconut oil", freeFrom: ["paraben-free"], priceKes: 900, availability: "available", availabilityConfirmedAt: today, concerns: ["very-dry-skin"] },
  { id: "tea-tree-shampoo", makerSlug: "veras-botanicals", category: "hair-care", name: "Tea Tree Sulphate-free Shampoo", description: "Gentle wash for a flaky scalp.", howToUse: "Massage into wet scalp, rinse.", ingredients: "Aloe vera, tea tree oil, coconut surfactant", freeFrom: ["sulphate-free", "paraben-free"], priceKes: 1200, availability: "low", availabilityConfirmedAt: today, concerns: ["dry-itchy-scalp", "dandruff"] },
  { id: "goat-milk-shea-soap", makerSlug: "wendys-naturals", category: "soaps", name: "Whipped Goat Milk & Shea Soap", description: "Gentle soap for sensitive skin.", howToUse: "Lather and rinse.", ingredients: "Goat milk, shea butter, olive oil", freeFrom: ["paraben-free", "fragrance-free"], priceKes: 600, availability: "available", availabilityConfirmedAt: today, concerns: ["sensitive-skin"] },
  { id: "charcoal-tea-tree-bar", makerSlug: "amani-soapworks", category: "soaps", name: "Charcoal & Tea Tree Bar", description: "Deep-cleansing bar.", howToUse: "Lather and rinse.", ingredients: "Activated charcoal, tea tree oil, coconut oil", freeFrom: ["paraben-free"], priceKes: 450, availability: "available", availabilityConfirmedAt: today, concerns: [] },
  { id: "hibiscus-tea", makerSlug: "kito-organics", category: "herbal-teas", name: "Hibiscus Tea, 100 g", description: "Tart, caffeine-free hibiscus.", howToUse: "Steep 5 minutes.", ingredients: "Dried hibiscus", freeFrom: [], priceKes: 450, availability: "available", availabilityConfirmedAt: today, concerns: ["stress-sleep"] },
  { id: "aloe-peppermint-mist", makerSlug: "kito-organics", category: "hair-care", name: "Aloe & Peppermint Scalp Mist", description: "Cooling spray for itchy scalps.", howToUse: "Spray on scalp daily.", ingredients: "Aloe vera, peppermint oil, water", freeFrom: ["paraben-free"], priceKes: 650, availability: "available", availabilityConfirmedAt: today, concerns: ["dry-itchy-scalp"] },
  { id: "rosemary-clove-oil", makerSlug: "mama-wanjiku-naturals", category: "oils", name: "Rosemary & Clove Scalp Oil", description: "A light oil for scalp and edges.", howToUse: "Massage a few drops into the scalp 2-3 times a week.", ingredients: "Rosemary, clove, peppermint, cold-pressed castor oil", freeFrom: [], priceKes: 850, availability: "available", availabilityConfirmedAt: today, concerns: ["dry-itchy-scalp", "thinning-edges", "slow-hair-growth"] },
  { id: "tummy-butter", makerSlug: "rift-valley-botanicals", category: "butters-creams", name: "Whipped Tummy Butter", description: "Rich shea and cocoa butter for skin during and after pregnancy.", howToUse: "Massage into tummy and hips daily.", ingredients: "Shea butter, cocoa butter, coconut oil, vitamin E", freeFrom: ["paraben-free"], priceKes: 1500, priceMaxKes: 2800, sizes: ["212ml", "330ml"], availability: "available", availabilityConfirmedAt: today, concerns: ["stretch-marks"] },
  { id: "beeswax-lip-balm", makerSlug: "rift-valley-botanicals", category: "lips", name: "Beeswax Lip Balm", description: "Soft balm for dry lips.", howToUse: "Apply as needed.", ingredients: "Beeswax, shea butter, coconut oil", freeFrom: ["paraben-free"], priceKes: 350, availability: "available", availabilityConfirmedAt: today, concerns: ["chapped-lips"] },
  { id: "baobab-body-oil", makerSlug: "mama-wanjiku-naturals", category: "oils", name: "Baobab Body Oil", description: "Rich oil for very dry skin.", howToUse: "Apply after bathing.", ingredients: "Baobab oil, vitamin E", freeFrom: ["fragrance-free"], priceKes: 950, availability: "available", availabilityConfirmedAt: today, concerns: ["very-dry-skin"] },
];
