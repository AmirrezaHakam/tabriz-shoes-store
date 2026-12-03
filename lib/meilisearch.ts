import {
  MeilisearchApiError,
  MeilisearchRequestError,
  MeilisearchTaskTimeOutError,
  Meilisearch,
  type Index,
  type Settings,
} from "meilisearch";
import type { Prisma } from "@prisma/client";

/**
 * Meilisearch wiring for the `products` index.
 *
 * This module is server-only. The sync script (`scripts/sync-search.ts`) rebuilds
 * the index, while the admin inventory route may update one product document.
 * Storefront pages query the index through `lib/product-search.ts`.
 */

export const PRODUCTS_INDEX = "products";

export const PRODUCT_SEARCHABLE_ATTRIBUTES = [
  "title",
  "subtitle",
  "description",
  "audience",
  "category",
  "material",
  "tags",
  "colorNames",
  "skuCode",
  "slug",
] as const;

export const PRODUCT_FILTERABLE_ATTRIBUTES = [
  "audience",
  "category",
  "material",
  "colorNames",
  "sizes",
  "priceIrt",
  "inStock",
] as const;

export const PRODUCT_SORTABLE_ATTRIBUTES = ["priceIrt", "createdAt", "popularity"] as const;

function synonymGroup(terms: string[]): Record<string, string[]> {
  return Object.fromEntries(terms.map((term) => [term, terms.filter((other) => other !== term)]));
}

/** Bidirectional Persian synonyms (صندل <-> سندل, ...). */
export const PRODUCT_SYNONYMS: Record<string, string[]> = {
  ...synonymGroup(["صندل", "سندل"]),
  ...synonymGroup(["کتونی", "کتانی", "اسنیکرز"]),
  ...synonymGroup(["اسپورت", "اسپرت", "ورزشی"]),
  ...synonymGroup(["بوت", "نیم‌بوت", "چکمه"]),
  ...synonymGroup(["بچگانه", "بچه‌گانه", "کودک"]),
};

export const PRODUCTS_INDEX_SETTINGS: Settings = {
  searchableAttributes: [...PRODUCT_SEARCHABLE_ATTRIBUTES],
  filterableAttributes: [...PRODUCT_FILTERABLE_ATTRIBUTES],
  sortableAttributes: [...PRODUCT_SORTABLE_ATTRIBUTES],
  synonyms: PRODUCT_SYNONYMS,
};

export type SearchProduct = Prisma.ProductGetPayload<{
  include: { colorways: true; variants: true };
}>;

export type ProductSearchDocument = {
  id: string;
  slug: string;
  skuCode: string;
  title: string;
  subtitle: string;
  description: string;
  audience: string;
  category: string;
  material: string;
  tags: string[];
  colorNames: string[];
  sizes: number[];
  priceIrt: number;
  compareAtIrt: number | null;
  inStock: boolean;
  featured: boolean;
  popularity: number;
  isPlaceholder: boolean;
  createdAt: string;
};

export function getMeilisearchHost(): string {
  return process.env.MEILISEARCH_HOST?.trim() || "http://127.0.0.1:7700";
}

/**
 * Meilisearch is optional. Local development keeps the historical localhost
 * default; production must opt in explicitly so a missing service never adds
 * latency to storefront or admin requests.
 */
export function isMeilisearchEnabled(): boolean {
  return Boolean(process.env.MEILISEARCH_HOST?.trim()) || process.env.NODE_ENV !== "production";
}

export function createMeilisearchClient(): Meilisearch {
  const host = getMeilisearchHost();
  const apiKey = process.env.MEILISEARCH_API_KEY?.trim();

  return new Meilisearch(apiKey ? { host, apiKey } : { host });
}

function parseStringArray(json: string): string[] {
  try {
    const parsed: unknown = JSON.parse(json);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function buildProductSearchDocument(product: SearchProduct): ProductSearchDocument {
  const colorNames = [...new Set(product.colorways.map((colorway) => colorway.name))];
  const sizes = [...new Set(product.variants.map((variant) => variant.size))].sort((a, b) => a - b);

  return {
    id: product.id,
    slug: product.slug,
    skuCode: product.skuCode,
    title: product.title,
    subtitle: product.subtitle,
    description: product.description,
    audience: product.audience,
    category: product.category,
    material: product.material,
    tags: parseStringArray(product.tagsJson),
    colorNames,
    sizes,
    priceIrt: product.priceIrt,
    compareAtIrt: product.compareAtIrt,
    inStock: product.inStock,
    featured: product.featured,
    popularity: product.popularity,
    isPlaceholder: product.isPlaceholder,
    createdAt: product.createdAt.toISOString(),
  };
}

/** Creates the index if needed, then applies the Phase 1 settings. */
export async function prepareProductsIndex(
  client: Meilisearch = createMeilisearchClient(),
): Promise<Index<ProductSearchDocument>> {
  try {
    await client.createIndex(PRODUCTS_INDEX, { primaryKey: "id" }).waitTask({ timeout: 20_000 });
  } catch (error) {
    if (!(error instanceof MeilisearchApiError) || error.cause?.code !== "index_already_exists") {
      throw error;
    }
  }

  const index = client.index<ProductSearchDocument>(PRODUCTS_INDEX);
  await index.updateSettings(PRODUCTS_INDEX_SETTINGS).waitTask({ timeout: 20_000 });

  return index;
}

export async function indexProducts(
  index: Index<ProductSearchDocument>,
  documents: ProductSearchDocument[],
): Promise<void> {
  const batchSize = 100;

  for (let start = 0; start < documents.length; start += batchSize) {
    const batch = documents.slice(start, start + batchSize);
    await index.addDocuments(batch, { primaryKey: "id" }).waitTask({ timeout: 30_000 });
  }
}

/**
 * Upserts one product document after an inventory mutation. Callers must treat
 * failures as non-fatal because Meilisearch is an optional search accelerator.
 */
export async function updateProductSearchDocument(
  product: SearchProduct,
  client: Meilisearch = createMeilisearchClient(),
): Promise<void> {
  const index = client.index<ProductSearchDocument>(PRODUCTS_INDEX);
  await index
    .updateDocuments([buildProductSearchDocument(product)], { primaryKey: "id" })
    .waitTask({ timeout: 8_000 });
}

/** True when the Meilisearch server is unreachable (not a settings/index error). */
export function isMeilisearchUnavailableError(error: unknown): boolean {
  if (error instanceof MeilisearchRequestError || error instanceof MeilisearchTaskTimeOutError) {
    return true;
  }

  const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  return /fetch failed|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|network|connection|socket/i.test(message);
}
