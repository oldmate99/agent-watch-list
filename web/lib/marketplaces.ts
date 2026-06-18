import axios from "axios";
import type { Product, ProductSource } from "@shared/types";

const PARSEBOT_API_KEY = process.env.PARSEBOT_API_KEY ?? "";
const PARSEBOT_BASE = "https://api.parse.bot";

const SCRAPERS: Record<ProductSource, string> = {
  temu: "19417d13-c955-4a31-bfb8-d40635cf048d",
  amazon: "e1dc349c-16b6-498a-a7e6-2462aef5b5b4",
  walmart: "17a61761-c01e-4c8c-8a28-89538156d89e",
  ebay: "caa8e1ad-f5a8-41c1-9bd2-54a8e19b6c35",
};

const client = axios.create({
  baseURL: PARSEBOT_BASE,
  headers: { "X-API-Key": PARSEBOT_API_KEY },
  timeout: 15000,
});

function normalizePrice(price: unknown): string {
  if (!price) return "";
  const s = String(price);
  if (/^[$£€¥]/.test(s)) return s;
  const n = parseFloat(s);
  return isNaN(n) ? s : `$${n.toFixed(2)}`;
}

function raw(data: Record<string, unknown>, ...keys: string[]): unknown {
  for (const k of keys) if (data[k] !== undefined) return data[k];
  return undefined;
}

export const ALL_SOURCES: ProductSource[] = ["amazon", "walmart", "ebay", "temu"];

export async function searchTemu(query: string, limit = 5): Promise<Product[]> {
  const { data } = await client.get(`/scraper/${SCRAPERS.temu}/search_products`, {
    params: { query, limit },
  });
  const items: Record<string, unknown>[] = data.data?.products ?? data.products ?? [];
  const code = process.env.NEXT_PUBLIC_TEMU_AFFILIATE_CODE;
  return items.slice(0, limit).map((item) => ({
    product_id: String(item.product_id ?? ""),
    title: String(item.title ?? ""),
    price: normalizePrice(item.price),
    market_price: normalizePrice(item.market_price) || undefined,
    discount_percent: Number(item.discount_percent) || undefined,
    rating: Number(item.rating) || undefined,
    review_count: item.review_count != null ? (item.review_count as string | number) : undefined,
    sold_count: item.sold_count != null ? (item.sold_count as string | number) : undefined,
    thumbnail: String(item.thumbnail ?? ""),
    source: "temu" as const,
    affiliate_url: code
      ? `https://www.temu.com/goods.html?goods_id=${item.product_id}&refer_affiliate_code=${code}`
      : `https://www.temu.com/goods.html?goods_id=${item.product_id}`,
  }));
}

export async function searchAmazon(query: string, limit = 5): Promise<Product[]> {
  const { data } = await client.get(`/scraper/${SCRAPERS.amazon}/search_products`, {
    params: { query, limit },
  });
  const items: Record<string, unknown>[] = data.data?.products ?? data.products ?? [];
  return items.slice(0, limit).map((item) => ({
    product_id: String(raw(item, "asin") ?? ""),
    title: String(raw(item, "title") ?? ""),
    price: normalizePrice(raw(item, "price")),
    rating: Number(raw(item, "rating")) || undefined,
    review_count: raw(item, "review_count") != null ? (raw(item, "review_count") as string | number) : undefined,
    thumbnail: String(raw(item, "image", "thumbnail") ?? ""),
    source: "amazon" as const,
    affiliate_url: `https://www.amazon.com/dp/${item.asin}`,
  }));
}

export async function searchWalmart(query: string, limit = 5): Promise<Product[]> {
  const { data } = await client.get(`/scraper/${SCRAPERS.walmart}/search_products`, {
    params: { query, limit },
  });
  const items: Record<string, unknown>[] = data.data?.items ?? data.items ?? [];
  return items.slice(0, limit).map((item) => {
    const id = String(raw(item, "us_item_id", "id") ?? "");
    return {
      product_id: id,
      title: String(raw(item, "name", "title") ?? ""),
      price: normalizePrice(raw(item, "price")),
      rating: Number(raw(item, "rating")) || undefined,
      thumbnail: String(raw(item, "image", "thumbnail") ?? ""),
      source: "walmart" as const,
      affiliate_url: String(raw(item, "url") ?? `https://www.walmart.com/ip/${id}`),
    };
  });
}

export async function searchEbay(query: string, limit = 5): Promise<Product[]> {
  const { data } = await client.get(`/scraper/${SCRAPERS.ebay}/search_listings`, {
    params: { query, limit },
  });
  const items: Record<string, unknown>[] = data.data?.listings ?? data.listings ?? [];
  return items.slice(0, limit).map((item) => {
    const id = String(raw(item, "item_id") ?? "");
    return {
      product_id: id,
      title: String(raw(item, "title") ?? ""),
      price: normalizePrice(raw(item, "price")),
      rating: Number(raw(item, "rating")) || undefined,
      thumbnail: String(raw(item, "img", "image", "thumbnail") ?? ""),
      source: "ebay" as const,
      affiliate_url: String(raw(item, "url") ?? `https://www.ebay.com/itm/${id}`),
    };
  });
}

const SEARCHERS: Record<ProductSource, (q: string, limit?: number) => Promise<Product[]>> = {
  temu: searchTemu,
  amazon: searchAmazon,
  walmart: searchWalmart,
  ebay: searchEbay,
};

export async function searchMarketplaces(
  query: string,
  sources: ProductSource[],
  limit = 5
): Promise<{ products: Product[]; errors: Partial<Record<ProductSource, string>> }> {
  const errors: Partial<Record<ProductSource, string>> = {};
  const results = await Promise.allSettled(
    sources.map(async (source) => {
      const items = await SEARCHERS[source](query, limit);
      return { source, items };
    })
  );

  const products: Product[] = [];
  for (const result of results) {
    if (result.status === "fulfilled") {
      products.push(...result.value.items);
    } else {
      const source = sources[results.indexOf(result)];
      errors[source] = result.reason?.message ?? "search failed";
    }
  }

  return { products, errors };
}

/** Re-find a locked listing by searching and matching product_id or title. */
export async function refreshLockedOffer(
  query: string,
  source: ProductSource,
  lock: { product_id: string; title: string }
): Promise<Product | null> {
  const items = await SEARCHERS[source](query, 10);
  const byId = items.find((p) => p.product_id === lock.product_id);
  if (byId) return byId;

  const lockTokens = tokenize(lock.title);
  let best: Product | null = null;
  let bestScore = 0;
  for (const item of items) {
    const score = titleOverlap(tokenize(item.title), lockTokens);
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }
  return bestScore >= 0.45 ? best : null;
}

function tokenize(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 2)
  );
}

function titleOverlap(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let hit = 0;
  for (const t of b) if (a.has(t)) hit++;
  return hit / Math.max(a.size, b.size);
}

export function parsebotConfigured(): boolean {
  return Boolean(PARSEBOT_API_KEY);
}
