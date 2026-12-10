// Shopify shops publish their catalogue at /products.json (public, read-only).
import { extractIngredients, shorten, stripHtml, tidyName, type ImportedProduct } from "./core";

interface ShopifyProduct {
  id: number | string;
  title: string;
  handle?: string;
  body_html?: string;
  product_type?: string;
  tags?: string[] | string;
  variants?: { title?: string; price?: string; available?: boolean }[];
  images?: { src?: string }[];
}

export function mapShopifyProducts(data: unknown, origin: string): ImportedProduct[] {
  const products = (data as { products?: ShopifyProduct[] })?.products;
  if (!Array.isArray(products)) return [];
  return products.map((p) => {
    const prices = (p.variants ?? []).map((v) => Number(v.price)).filter(Number.isFinite);
    const min = prices.length ? Math.min(...prices) : 0;
    const max = prices.length ? Math.max(...prices) : 0;
    const full = stripHtml(p.body_html ?? "");
    const tags = Array.isArray(p.tags) ? p.tags : (p.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean);
    const sizeVariants = (p.variants ?? []).filter((v) => v.title && v.title !== "Default Title" && Number.isFinite(Number(v.price)));
    const sizes = sizeVariants.map((v) => v.title!);
    const sizePrices = sizeVariants.length > 1
      ? sizeVariants.map((v) => ({ label: v.title!.slice(0, 40), priceKes: Math.round(Number(v.price)), inStock: v.available !== false }))
      : undefined;
    return {
      externalId: String(p.id),
      name: tidyName(stripHtml(p.title)),
      priceKes: Math.round(min),
      priceMaxKes: max > min ? Math.round(max) : undefined,
      sizes,
      sizePrices,
      inStock: (p.variants ?? []).some((v) => v.available !== false),
      siteCategories: [p.product_type ?? "", ...tags].filter(Boolean),
      description: shorten(full),
      ingredients: extractIngredients(full),
      url: p.handle ? `${origin}/products/${p.handle}` : undefined,
      imageUrl: p.images?.[0]?.src,
    };
  });
}
