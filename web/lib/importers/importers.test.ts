import { test } from "node:test";
import assert from "node:assert/strict";
import { extractIngredients, shorten, stripHtml, suggestCategory, tidyName, toReviewItems } from "./core";
import { mapShopifyProducts } from "./shopify";
import { mapWooProducts, mapWooVariations } from "./woocommerce";
import { checkPublicUrl } from "./fetch";

// Made-up sample shaped like a WooCommerce Store API response.
const WOO = [
  {
    id: 101,
    name: "Scalp &amp; Edges Oil",
    permalink: "https://example-shop.co.ke/product/scalp-oil/",
    prices: { price: "160000", currency_minor_unit: 2, price_range: { min_amount: "160000", max_amount: "300000" } },
    is_in_stock: true,
    categories: [{ name: "Hair" }],
    description: "<p>A light oil for itchy scalp and thinning edges.</p><p>Heals damaged follicles fast.</p><p><strong>Ingredients:</strong> rosemary oil, castor oil, peppermint.</p>",
    images: [{ src: "https://example-shop.co.ke/img/scalp.jpg" }],
    attributes: [{ name: "Size", terms: [{ name: "50ml" }, { name: "100ml" }] }],
  },
  { id: 102, name: "Black Soap", prices: { price: "25000", currency_minor_unit: 2 }, is_in_stock: false, categories: [{ name: "Bath" }], description: "<p>Gentle soap.</p>" },
];

test("WooCommerce products map to Asili fields", () => {
  const [oil, soap] = mapWooProducts(WOO);
  assert.equal(oil.name, "Scalp & Edges Oil");
  assert.equal(oil.priceKes, 1600);
  assert.equal(oil.priceMaxKes, 3000);
  assert.deepEqual(oil.sizes, ["50ml", "100ml"]);
  assert.equal(oil.ingredients, "rosemary oil, castor oil, peppermint");
  assert.equal(oil.imageUrl, "https://example-shop.co.ke/img/scalp.jpg");
  assert.equal(soap.inStock, false);
  assert.equal(soap.priceKes, 250);
  assert.equal(soap.priceMaxKes, undefined);
});

test("review items get category, concerns and an optional wording tip", () => {
  const [oil, soap] = toReviewItems(mapWooProducts(WOO));
  assert.equal(oil.category, "hair-care");
  assert.ok(oil.concerns.includes("dry-itchy-scalp"));
  assert.ok(oil.concerns.includes("thinning-edges"));
  assert.deepEqual(oil.claims, ["heal"]);
  assert.ok(oil.suggestedDescription && !/heal/i.test(oil.suggestedDescription));
  assert.equal(soap.category, "soaps");
  assert.equal(soap.suggestedDescription, undefined);
});

test("Shopify products map to Asili fields", () => {
  const [p] = mapShopifyProducts({
    products: [{ id: 9, title: "Lip Balm", handle: "lip-balm", body_html: "<p>Soft balm for dry lips.</p>", product_type: "Lips", tags: "balm, beeswax",
      variants: [{ title: "Tub", price: "400.00", available: true }, { title: "Stick", price: "350.00", available: false }] }],
  }, "https://shop.example.com");
  assert.equal(p.priceKes, 350);
  assert.equal(p.priceMaxKes, 400);
  assert.deepEqual(p.sizes, ["Tub", "Stick"]);
  assert.equal(p.inStock, true);
  assert.equal(p.url, "https://shop.example.com/products/lip-balm");
});

test("categories: product name wins, gift sets recognised", () => {
  assert.equal(suggestCategory("Beard Bloom Butter", ["Beard"]), "beard");
  assert.equal(suggestCategory("Essential Oils Discovery Set", []), "gift-sets");
  assert.equal(suggestCategory("Bentonite clay", ["Face", "Face masks"]), "face");
});

test("HTML is turned into clean text", () => {
  assert.equal(stripHtml("<p>Shea &amp; cocoa</p><p>Rich&nbsp;butter</p>"), "Shea & cocoa\nRich butter");
  assert.equal(extractIngredients("No list here"), undefined);
});

test("only public website addresses can be read", () => {
  assert.equal(checkPublicUrl("mugzies.example.co.ke")?.origin, "https://mugzies.example.co.ke");
  assert.equal(checkPublicUrl("http://localhost:3000"), null);
  assert.equal(checkPublicUrl("https://192.168.1.10"), null);
  assert.equal(checkPublicUrl("https://[::1]"), null);
  assert.equal(checkPublicUrl("ftp://example.com"), null);
  assert.equal(checkPublicUrl("https://intranet"), null);
});

test("names are tidied when the site used all lower case", () => {
  assert.equal(tidyName("hair butter |protein free"), "Hair Butter · Protein Free");
  assert.equal(tidyName("Mugzie's OG Butter"), "Mugzie's OG Butter");
});

test("descriptions don't end on a dangling heading", () => {
  assert.equal(shorten("A rich butter.\nWhat's inside and why it works:"), "A rich butter.");
  assert.equal(shorten("Soft balm.\nIngredients: beeswax\nHow to use:"), "Soft balm.");
});

test("candles, foot soaks and coconut products get the right category", () => {
  assert.equal(suggestCategory("Mango & Coconut Milk Candle", ["Soy Candles"]), "candles");
  assert.equal(suggestCategory("Lavender Foot Soak", ["Foot Soak"]), "bath");
  assert.equal(suggestCategory("Soy Candle Gift Box", ["Gift Boxes"]), "gift-sets");
  assert.equal(suggestCategory("Roasted Macadamia Nuts", []), "snacks");
});

test("size options only for products that come in several sizes", () => {
  const [single, variable] = mapWooProducts([
    { id: 1, name: "Pure Shea Butter – 220g", type: "simple", prices: { price: "170000", currency_minor_unit: 2 },
      attributes: [{ name: "Size", terms: [{ name: "125g" }] }] },
    { id: 2, name: "Pure Shea Oil", type: "variable", prices: { price: "170000", currency_minor_unit: 2, price_range: { min_amount: "170000", max_amount: "270000" } },
      attributes: [{ name: "Size", terms: [{ name: "300ml" }, { name: "500ml" }] }] },
  ]);
  assert.deepEqual(single.sizes, []);
  assert.deepEqual(variable.sizes, ["300ml", "500ml"]);
  assert.equal(variable.priceMaxKes, 2700);
});

test("only body, face and hair care are shown to buyers for now; the rest stays listed", async () => {
  const { isShownCategory, getShownCategories, getCategories } = await import("../data");
  for (const slug of ["soaps", "bath", "butters-creams", "oils", "face", "lips", "hair-care"]) assert.ok(isShownCategory(slug), slug);
  for (const slug of ["candles", "herbal-teas", "snacks", "gift-sets", "accessories"]) assert.ok(!isShownCategory(slug), slug);
  assert.ok(getCategories().length > getShownCategories().length);
  assert.equal(suggestCategory("Soap Deck", ["Soap Bars"]), "accessories");
});

test("database rows become app products (numbers, empty lists, missing photos)", async () => {
  const { rowToProduct } = await import("../db");
  const p = rowToProduct({
    id: "liafro-11403", maker_slug: "liafro", category: "lips", name: "Lip Balm", description: "", how_to_use: "",
    ingredients: "Shea", free_from: null, price_kes: "300.00", price_max_kes: null, sizes: [], image_url: null,
    source_url: "https://liafro.com/shop/lip-balm/", availability: "available", availability_confirmed_at: "2026-12-10T00:00:00Z",
    concerns: ["chapped-lips"],
  });
  assert.equal(p.priceKes, 300);
  assert.equal(p.priceMaxKes, undefined);
  assert.equal(p.sizes, undefined);
  assert.equal(p.imageUrl, undefined);
  assert.deepEqual(p.freeFrom, []);
  assert.deepEqual(p.concerns, ["chapped-lips"]);
  assert.equal(rowToProduct({ id: "x", maker_slug: "m", category: "c", name: "n", description: "", how_to_use: "",
    ingredients: "", free_from: [], price_kes: 950, price_max_kes: "1700.00", sizes: ["125g", "220g"], image_url: "https://i", source_url: null,
    availability: "low", availability_confirmed_at: "2026-12-10T00:00:00Z", concerns: [] }).priceMaxKes, 1700);
});

test("WooCommerce: each size keeps its own price (clove oil 15ml / 30ml)", () => {
  const products = [{
    id: 3441, name: "clove essential oil", type: "variable",
    prices: { currency_minor_unit: 2, price: "100000", price_range: { min_amount: "100000", max_amount: "180000" } },
    attributes: [{ name: "size", terms: [{ name: "15ml" }, { name: "30ml" }] }],
    variations: [{ id: 3532 }, { id: 3533 }],
  }];
  const variations = [
    { id: 3533, parent: 3441, type: "variation", prices: { currency_minor_unit: 2, price: "180000" }, is_in_stock: false, variation: "size: 30ml" },
    { id: 3532, parent: 3441, type: "variation", prices: { currency_minor_unit: 2, price: "100000" }, variation: "size: 15ml" },
    { id: 9, parent: 1, variation: "" },
  ];
  const [p] = mapWooProducts(products, mapWooVariations(variations));
  assert.deepEqual(p.sizePrices, [
    { label: "15ml", priceKes: 1000, inStock: true },
    { label: "30ml", priceKes: 1800, inStock: false },
  ]);
  assert.deepEqual(p.sizes, ["15ml", "30ml"]);
  assert.equal(p.priceKes, 1000);
  assert.equal(p.priceMaxKes, 1800);
  // Without the size list, the product still imports with its price range.
  const [q] = mapWooProducts(products);
  assert.equal(q.sizePrices, undefined);
  assert.equal(q.priceMaxKes, 1800);
});

test("Shopify: each variant's price becomes a size price", () => {
  const [p] = mapShopifyProducts({ products: [{ id: 1, title: "Rose Oil", variants: [
    { title: "15ml", price: "900.00", available: true }, { title: "30ml", price: "1600.00", available: true },
  ] }] }, "https://shop.example");
  assert.deepEqual(p.sizePrices, [{ label: "15ml", priceKes: 900, inStock: true }, { label: "30ml", priceKes: 1600, inStock: true }]);
});

test("one odd product never stops a whole shop from syncing", async () => {
  const { cleanImported } = await import("./core");
  assert.equal(stripHtml("Soap &#99999999; bar &#0; ok"), "Soap bar ok");
  const woo = mapWooProducts([
    { id: 1, name: "Good Soap", prices: { price: "45000", currency_minor_unit: 2 }, categories: [{ name: 42 }, null], permalink: "javascript:alert(1)",
      images: [{ src: "javascript:alert(1)" }] },
    { id: 2, name: "Bad\u0000 Name \uD83D", prices: { price: "45000", currency_minor_unit: 2 }, categories: [] },
  ]);
  const items = toReviewItems(woo);
  assert.equal(items.length, 2);
  assert.equal(items[0].url, undefined);
  assert.equal(items[0].imageUrl, undefined);
  assert.equal(items[1].name, "Bad Name �");
  assert.equal(cleanImported({ ...woo[0], priceKes: 1e9 }), null); // a silly price is skipped, not saved
  const label = "Big jar " + "🌿".repeat(40);
  const shop = mapShopifyProducts({ products: [{ id: 9, title: "Jar", variants: [{ title: label, price: "500" }, { title: "Small", price: "300" }] }] }, "https://x.example");
  assert.ok(shop[0].sizePrices!.every((s) => !/[\uD800-\uDBFF]$/.test(s.label)));
});

test("categories: soaps are Soaps, a butter with an essential oil is a butter, food isn't body care (Bahari Coconut)", () => {
  assert.equal(suggestCategory("100Grams BAHARI TUMERIC SOAP", ["Soaps"]), "soaps");
  assert.equal(suggestCategory("Bahari Goat milk +Lavender liquid soap 500ml", ["Soaps"]), "soaps");
  assert.equal(suggestCategory("Bahari Shea Butter with TeaTree essential oil 250gm", ["Shea Butters"]), "butters-creams");
  assert.equal(suggestCategory("Lavender Essential Oil 10ml", ["Essential oils"]), "essential-oils");
  assert.equal(suggestCategory("1KG...mmmMnazi Coconut Flour", ["Coconut Flours"]), "snacks");
  assert.equal(suggestCategory("Bath Salts with Eucalyptus", []), "bath");
  assert.equal(suggestCategory("Mystery item", []), "bath", "unknown goes to the general shelf, not Soaps");
});

test("lip scrubs are for lips, hair tools are accessories, stray full stops go (Double C, Julez)", () => {
  assert.equal(suggestCategory("Always Kiss Lip Scrub.", ["Lips"]), "lips");
  assert.equal(suggestCategory("Spa In A Jar Foaming Body Scrub", ["Body"]), "bath");
  for (const n of ["Detangling Brush", "Wide Tooth Comb", "Deep Conditioning Cap", "Applicator Bottle"]) assert.equal(suggestCategory(n, ["Hair Tools"]), "accessories", n);
  assert.equal(suggestCategory("Deep Conditioner 500ml", ["Hair"]), "hair-care");
  assert.equal(tidyName("Lip Balms."), "Lip Balms");
  assert.equal(tidyName("Anti Dandruff Gel. "), "Anti Dandruff Gel");
});

test("supplements go to their own hidden shelf; face and hair powders stay body care (Organic Cravings)", () => {
  for (const n of ["Moringa Powder", "Ashwagandha Powder", "Marine Collagen Extract", "Red Maca Root Extract", "Horny Goat Weed Extract", "Sea Moss Powder"]) {
    assert.equal(suggestCategory(n, ["Immunity Boost"]), "supplements", n);
  }
  assert.equal(suggestCategory("Qasil powder", ["Face"]), "face");
  assert.equal(suggestCategory("Chebe Powder", ["Haircare"]), "hair-care");
  assert.equal(suggestCategory("Jojoba Oil – Skin Hydration & Hair Care", ["Organic Oils"]), "hair-care");
  assert.equal(suggestCategory("Castor Oil & Pokeroot Blend", ["Organic Oils"]), "oils");
});

test("shampoos and conditioners are hair care, even when named after soap or tea", () => {
  assert.equal(suggestCategory("Africa Black Soap & Tea Tree shampoo", []), "hair-care");
  assert.equal(suggestCategory("Hibiscus Tea Conditioner", []), "hair-care");
  assert.equal(suggestCategory("Chebe Leave-In Conditioner", []), "hair-care");
  assert.equal(suggestCategory("Chebe Infused Oil", []), "hair-care");
  assert.equal(suggestCategory("Chebe Hair Powder – 100g", []), "hair-care");
  assert.equal(suggestCategory("Tea Tree Essential Oil", []), "essential-oils");
  assert.equal(suggestCategory("Hibiscus Herbal Tea", []), "herbal-teas");
  assert.equal(suggestCategory("Black Soap", []), "soaps");
});

test("frankincense is not a candle; foods and herbs taken by mouth stay off the shown shelves", () => {
  assert.equal(suggestCategory("Frankincense & Castor Oil Serum", []), "face");
  assert.equal(suggestCategory("Glow Up Cleanser", []), "face");
  assert.equal(suggestCategory("Celtic Sea Salt", []), "snacks");
  assert.equal(suggestCategory("Cayenne Pepper", []), "snacks");
  assert.equal(suggestCategory("Milk Thistle", []), "supplements");
  assert.equal(suggestCategory("Dead Sea Bath Salt", []), "bath");
  assert.equal(suggestCategory("Incense Sticks", []), "candles");
});

test("categories: shelf mistakes found with Mara Organics and Jani Beauty", () => {
  const cases: [string, string[]][] = [
    // Cocoa in a butter or soap is body care; cocoa, flour and seeds on their own are food.
    ["butters-creams", ["Cocoa Butter", "Vanilla Cocoa & Shea Whipped Body Butter", "Coffee Body Butter"]],
    ["soaps", ["Cocoa & Oat Soap"]],
    ["snacks", ["Cocoa Powder", "Chia Seeds", "Pumpkin Seeds", "Rose Flower Buds", "Peanut Butter"]],
    ["oils", ["Flax Seed Oil", "Bhringraj Oil Infusion"]],
    // Common misspellings.
    ["essential-oils", ["Cinnamon Bark Essentail Oil", "Eucalyptus Essentail Oil", "Frankinscence Essential Oil"]],
    // "lip" only as a word: not "Slippery" or "Clip".
    ["supplements", ["Slippery Elm Powder", "Aloe Vera Juice", "Moringa Powder", "Amla Powder"]],
    ["accessories", ["Crocodile Hair Clip", "Professional Hair Shears", "Microfiber Towel", "Ultrasonic Aroma Air Humidifier"]],
    ["lips", ["Lip Balm", "Tinted Lipstick", "Always Kiss Lip Scrub"]],
    ["face", ["Kaolin Clay", "Bentonite Clay", "Rhassoul Clay Morrocan", "Qasil Powder", "Activated Charcoal", "Sandalwood Powder", "Restore Eye Cream", "Pure Aloe Vera Gel"]],
    ["hair-care", ["Hairplenish Conditioning Hair Mask", "Shikakai Powder", "Aritha Powder", "Indigo Powder", "Henna Powder", "Bhringraj Powder", "Popular Ayurvedic Powders"]],
    ["candles", ["Lala Salama Range Pillow Mist"]],
    ["gift-sets", ["Mint To Be Collection", "Mood magic Relax & Reset Duo", "Beauty Advent Calendar", "Zest For Life Full Range", "Jani Beauty Gift Card"]],
  ];
  for (const [shelf, names] of cases) for (const n of names) assert.equal(suggestCategory(n, []), shelf, n);
  // "Collection" in a website's own category says nothing about the product.
  assert.equal(suggestCategory("Mint To Be Body Lotion", ["Mint To Be Collection"]), "butters-creams");
  assert.equal(suggestCategory("Glow Drops", ["Summer Collection", "Face"]), "face");
});
