import { Meilisearch, MeilisearchApiError } from "meilisearch";
import {
  AUDIENCES,
  CATEGORIES,
  MATERIALS,
  parseCatalogImages,
  type Audience,
  type CatalogImage,
  type Category,
  type Material,
} from "./catalog";
import {
  PRODUCTS_INDEX,
  getMeilisearchHost,
  isMeilisearchEnabled,
  isMeilisearchUnavailableError,
  type ProductSearchDocument,
  type SearchProduct,
} from "./meilisearch";
import { prisma } from "./prisma";

export type ProductOrderBy = "newest" | "price_asc" | "price_desc" | "popular";

export type ProductColorwayDTO = {
  id: string;
  name: string;
  hexCode: string;
  stockQty: number;
  storeStockQty: number;
  images: CatalogImage[];
};

export type ProductHitDTO = {
  id: string;
  slug: string;
  skuCode: string;
  title: string;
  subtitle: string;
  audience: Audience;
  category: Category;
  material: Material;
  priceIrt: number;
  compareAtIrt: number | null;
  inStock: boolean;
  featured: boolean;
  popularity: number;
  createdAt: string;
  sizes: number[];
  colorways: ProductColorwayDTO[];
};

export type FacetCountItem = {
  value: string;
  count: number;
};

export type SizeFacetItem = {
  value: number;
  count: number;
};

export type ColorFacetItem = {
  value: string;
  hexCode: string;
  count: number;
};

export type ProductFacets = {
  audiences: FacetCountItem[];
  categories: FacetCountItem[];
  materials: FacetCountItem[];
  sizes: SizeFacetItem[];
  colors: ColorFacetItem[];
  priceRange: {
    min: number;
    max: number;
  };
};

export type ProductSearchParams = {
  q?: string;
  audience?: string;
  category?: string;
  material?: string;
  size?: number;
  color?: string;
  min_price?: number;
  max_price?: number;
  in_stock?: boolean;
  orderby?: ProductOrderBy;
  page?: number;
  limit?: number;
};

export type ProductSearchResponse = {
  hits: ProductHitDTO[];
  total: number;
  page: number;
  totalPages: number;
  engine: "meilisearch" | "prisma";
  facets: ProductFacets;
};

const VALID_ORDER_BY: ReadonlySet<ProductOrderBy> = new Set([
  "newest",
  "price_asc",
  "price_desc",
  "popular",
]);

/** Normalizes Persian/Arabic characters and strips ZWNJ for resilient matching. */
export function normalizePersianText(input: string): string {
  return input
    .trim()
    .replaceAll("\u200c", "")
    .replaceAll("\u200d", "")
    .replaceAll("ي", "ی")
    .replaceAll("ك", "ک")
    .replaceAll("ة", "ه")
    .replaceAll("أ", "ا")
    .replaceAll("إ", "ا")
    .replaceAll("ؤ", "و")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/\s+/g, " ")
    .toLowerCase();
}

const RAW_SYNONYM_GROUPS: ReadonlyArray<ReadonlyArray<string>> = [
  ["صندل", "سندل"],
  ["کتونی", "کتانی", "اسنیکرز"],
  ["اسپورت", "اسپرت", "ورزشی"],
  ["بوت", "نیم‌بوت", "نیمبوت", "چکمه"],
  ["بچگانه", "بچه‌گانه", "بچهگانه", "کودک"],
];

const SYNONYM_LOOKUP = new Map<string, string[]>();

for (const group of RAW_SYNONYM_GROUPS) {
  const normalizedGroup = [...new Set(group.map(normalizePersianText))];
  for (const term of normalizedGroup) {
    SYNONYM_LOOKUP.set(term, normalizedGroup);
  }
}

/**
 * Expands a raw search query into token groups with Persian synonym variants
 * (e.g. "سندل" -> [["سندل", "صندل"]]).
 */
export function expandPersianTokens(query: string): string[][] {
  let normalized = normalizePersianText(query);
  if (!normalized) {
    return [];
  }

  // Collapse spaced multi-word variants before splitting into tokens.
  normalized = normalized
    .replaceAll("نیم بوت", "نیمبوت")
    .replaceAll("بچه گانه", "بچهگانه");

  const tokens = normalized.split(" ").filter(Boolean);
  return tokens.map((token) => SYNONYM_LOOKUP.get(token) ?? [token]);
}

function getSingleParam(
  source: URLSearchParams | Record<string, string | string[] | undefined>,
  key: string,
): string | undefined {
  if (source instanceof URLSearchParams) {
    const val = source.get(key)?.trim();
    return val ? val : undefined;
  }

  const raw = source[key];
  const first = Array.isArray(raw) ? raw[0] : raw;
  const trimmed = first?.trim();
  return trimmed ? trimmed : undefined;
}

function parseOptionalInt(value: string | undefined): number | undefined {
  if (!value) {
    return undefined;
  }
  const normalized = normalizePersianText(value).replace(/,/g, "");
  if (!/^\d+$/.test(normalized)) {
    return undefined;
  }
  const parsed = Number.parseInt(normalized, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function parseProductSearchParams(
  source: URLSearchParams | Record<string, string | string[] | undefined>,
): ProductSearchParams {
  const q = getSingleParam(source, "q");
  const audience = getSingleParam(source, "audience");
  const category = getSingleParam(source, "category");
  const material = getSingleParam(source, "material");
  const color = getSingleParam(source, "color");
  const size = parseOptionalInt(getSingleParam(source, "size"));
  const min_price = parseOptionalInt(getSingleParam(source, "min_price"));
  const max_price = parseOptionalInt(getSingleParam(source, "max_price"));
  const in_stock = getSingleParam(source, "in_stock") === "true" ? true : undefined;

  const rawOrderBy = getSingleParam(source, "orderby") as ProductOrderBy | undefined;
  const orderby = rawOrderBy && VALID_ORDER_BY.has(rawOrderBy) ? rawOrderBy : undefined;

  const rawPage = parseOptionalInt(getSingleParam(source, "page")) ?? 1;
  const rawLimit = parseOptionalInt(getSingleParam(source, "limit")) ?? 12;

  return {
    q,
    audience,
    category,
    material,
    size,
    color,
    min_price,
    max_price,
    in_stock,
    orderby,
    page: Math.max(1, rawPage),
    limit: Math.max(1, Math.min(48, rawLimit)),
  };
}

type PreparedProduct = {
  dto: ProductHitDTO;
  haystack: string;
  titleNormalized: string;
  colorSet: Set<string>;
  sizeSet: Set<number>;
  createdAtMs: number;
};

function parseTags(tagsJson: string): string[] {
  try {
    const parsed: unknown = JSON.parse(tagsJson);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function prepareProduct(row: SearchProduct): PreparedProduct {
  const sizes = [...new Set(row.variants.map((variant) => variant.size))].sort((a, b) => a - b);

  const colorways: ProductColorwayDTO[] = row.colorways.map((colorway) => {
    const matchingVariants = row.variants.filter((variant) => variant.colorwayId === colorway.id);
    const stockQty = matchingVariants[0]?.stockQty ?? 0;
    const storeStockQty = matchingVariants[0]?.storeStockQty ?? 0;

    return {
      id: colorway.id,
      name: colorway.name,
      hexCode: colorway.hexCode,
      stockQty,
      storeStockQty,
      images: parseCatalogImages(colorway.imagesJson),
    };
  });

  const tags = parseTags(row.tagsJson);
  const colorNames = colorways.map((colorway) => colorway.name);

  const haystack = normalizePersianText(
    [
      row.title,
      row.subtitle,
      row.description,
      row.audience,
      row.category,
      row.material,
      row.skuCode,
      row.slug,
      ...tags,
      ...colorNames,
    ].join(" "),
  );

  return {
    dto: {
      id: row.id,
      slug: row.slug,
      skuCode: row.skuCode,
      title: row.title,
      subtitle: row.subtitle,
      audience: row.audience as Audience,
      category: row.category as Category,
      material: row.material as Material,
      priceIrt: row.priceIrt,
      compareAtIrt: row.compareAtIrt,
      inStock: row.inStock,
      featured: row.featured,
      popularity: row.popularity,
      createdAt: row.createdAt.toISOString(),
      sizes,
      colorways,
    },
    haystack,
    titleNormalized: normalizePersianText(row.title),
    colorSet: new Set(colorNames),
    sizeSet: new Set(sizes),
    createdAtMs: row.createdAt.getTime(),
  };
}

type FilterKey = "audience" | "category" | "material" | "size" | "color" | "price" | "in_stock";

function matchesPreparedProduct(
  item: PreparedProduct,
  params: ProductSearchParams,
  tokenGroups: string[][],
  ignore?: FilterKey,
): boolean {
  if (tokenGroups.length > 0) {
    for (const group of tokenGroups) {
      if (!group.some((variant) => item.haystack.includes(variant))) {
        return false;
      }
    }
  }

  if (ignore !== "audience" && params.audience && item.dto.audience !== params.audience) {
    return false;
  }
  if (ignore !== "category" && params.category && item.dto.category !== params.category) {
    return false;
  }
  if (ignore !== "material" && params.material && item.dto.material !== params.material) {
    return false;
  }
  if (ignore !== "size" && params.size !== undefined && !item.sizeSet.has(params.size)) {
    return false;
  }
  if (ignore !== "color" && params.color && !item.colorSet.has(params.color)) {
    return false;
  }
  if (ignore !== "in_stock" && params.in_stock && !item.dto.inStock) {
    return false;
  }
  if (ignore !== "price") {
    if (params.min_price !== undefined && item.dto.priceIrt < params.min_price) {
      return false;
    }
    if (params.max_price !== undefined && item.dto.priceIrt > params.max_price) {
      return false;
    }
  }

  return true;
}

function computeRelevanceScore(item: PreparedProduct, tokenGroups: string[][]): number {
  if (tokenGroups.length === 0) {
    return 0;
  }

  let score = 0;
  for (const group of tokenGroups) {
    if (group.some((variant) => item.titleNormalized.includes(variant))) {
      score += 10;
    }
    if (group.some((variant) => normalizePersianText(item.dto.category) === variant)) {
      score += 6;
    }
    if (group.some((variant) => normalizePersianText(item.dto.material).includes(variant))) {
      score += 4;
    }
  }
  return score;
}

function sortPreparedProducts(
  items: PreparedProduct[],
  orderby: ProductOrderBy | undefined,
  tokenGroups: string[][],
): PreparedProduct[] {
  const sorted = [...items];

  sorted.sort((a, b) => {
    if (!orderby && tokenGroups.length > 0) {
      const scoreDiff =
        computeRelevanceScore(b, tokenGroups) - computeRelevanceScore(a, tokenGroups);
      if (scoreDiff !== 0) {
        return scoreDiff;
      }
    }

    switch (orderby) {
      case "price_asc":
        return a.dto.priceIrt - b.dto.priceIrt || b.dto.popularity - a.dto.popularity;
      case "price_desc":
        return b.dto.priceIrt - a.dto.priceIrt || b.dto.popularity - a.dto.popularity;
      case "newest":
        return b.createdAtMs - a.createdAtMs || b.dto.popularity - a.dto.popularity;
      case "popular":
      default:
        return b.dto.popularity - a.dto.popularity || b.createdAtMs - a.createdAtMs;
    }
  });

  return sorted;
}

function computeFacets(
  allPrepared: PreparedProduct[],
  params: ProductSearchParams,
  tokenGroups: string[][],
): ProductFacets {
  const audienceCounts = new Map<string, number>();
  for (const item of allPrepared) {
    if (matchesPreparedProduct(item, params, tokenGroups, "audience")) {
      audienceCounts.set(item.dto.audience, (audienceCounts.get(item.dto.audience) ?? 0) + 1);
    }
  }

  const categoryCounts = new Map<string, number>();
  for (const item of allPrepared) {
    if (matchesPreparedProduct(item, params, tokenGroups, "category")) {
      categoryCounts.set(item.dto.category, (categoryCounts.get(item.dto.category) ?? 0) + 1);
    }
  }

  const materialCounts = new Map<string, number>();
  for (const item of allPrepared) {
    if (matchesPreparedProduct(item, params, tokenGroups, "material")) {
      materialCounts.set(item.dto.material, (materialCounts.get(item.dto.material) ?? 0) + 1);
    }
  }

  const sizeCounts = new Map<number, number>();
  for (const item of allPrepared) {
    if (matchesPreparedProduct(item, params, tokenGroups, "size")) {
      for (const size of item.sizeSet) {
        sizeCounts.set(size, (sizeCounts.get(size) ?? 0) + 1);
      }
    }
  }

  const colorCounts = new Map<string, { hexCode: string; count: number }>();
  for (const item of allPrepared) {
    if (matchesPreparedProduct(item, params, tokenGroups, "color")) {
      for (const colorway of item.dto.colorways) {
        const prev = colorCounts.get(colorway.name);
        colorCounts.set(colorway.name, {
          hexCode: prev?.hexCode ?? colorway.hexCode,
          count: (prev?.count ?? 0) + 1,
        });
      }
    }
  }

  const priceCandidates = allPrepared.filter((item) =>
    matchesPreparedProduct(item, params, tokenGroups, "price"),
  );
  const priceSource = priceCandidates.length > 0 ? priceCandidates : allPrepared;
  const prices = priceSource.map((item) => item.dto.priceIrt);

  return {
    audiences: AUDIENCES.map((value) => ({
      value,
      count: audienceCounts.get(value) ?? 0,
    })),
    categories: CATEGORIES.map((value) => ({
      value,
      count: categoryCounts.get(value) ?? 0,
    })),
    materials: MATERIALS.map((value) => ({
      value,
      count: materialCounts.get(value) ?? 0,
    })),
    sizes: [...sizeCounts.entries()]
      .sort(([a], [b]) => a - b)
      .map(([value, count]) => ({ value, count })),
    colors: [...colorCounts.entries()]
      .sort((a, b) => b[1].count - a[1].count)
      .map(([value, info]) => ({
        value,
        hexCode: info.hexCode,
        count: info.count,
      })),
    priceRange: {
      min: prices.length > 0 ? Math.min(...prices) : 0,
      max: prices.length > 0 ? Math.max(...prices) : 0,
    },
  };
}

function escapeMeiliFilterValue(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function buildMeiliFilters(params: ProductSearchParams): string[] {
  const filters: string[] = [];

  if (params.audience) {
    filters.push(`audience = "${escapeMeiliFilterValue(params.audience)}"`);
  }
  if (params.category) {
    filters.push(`category = "${escapeMeiliFilterValue(params.category)}"`);
  }
  if (params.material) {
    filters.push(`material = "${escapeMeiliFilterValue(params.material)}"`);
  }
  if (params.size !== undefined) {
    filters.push(`sizes = ${params.size}`);
  }
  if (params.color) {
    filters.push(`colorNames = "${escapeMeiliFilterValue(params.color)}"`);
  }
  if (params.min_price !== undefined) {
    filters.push(`priceIrt >= ${params.min_price}`);
  }
  if (params.max_price !== undefined) {
    filters.push(`priceIrt <= ${params.max_price}`);
  }
  if (params.in_stock) {
    filters.push("inStock = true");
  }

  return filters;
}

function buildMeiliSort(
  orderby: ProductOrderBy | undefined,
  hasQuery: boolean,
): string[] | undefined {
  switch (orderby) {
    case "price_asc":
      return ["priceIrt:asc", "popularity:desc"];
    case "price_desc":
      return ["priceIrt:desc", "popularity:desc"];
    case "newest":
      return ["createdAt:desc", "popularity:desc"];
    case "popular":
      return ["popularity:desc", "createdAt:desc"];
    default:
      return hasQuery ? undefined : ["popularity:desc", "createdAt:desc"];
  }
}

function isMissingMeiliIndexError(error: unknown): boolean {
  return (
    error instanceof MeilisearchApiError &&
    (error.cause?.code === "index_not_found" || error.response?.status === 404)
  );
}

async function tryMeilisearchQuery(
  params: ProductSearchParams,
  page: number,
  limit: number,
): Promise<{ ids: string[]; total: number; totalPages: number } | null> {
  if (!isMeilisearchEnabled()) {
    return null;
  }

  const host = getMeilisearchHost();
  const apiKey = process.env.MEILISEARCH_API_KEY?.trim();

  const client = new Meilisearch({
    host,
    ...(apiKey ? { apiKey } : {}),
    timeout: 700,
  });

  try {
    const index = client.index<ProductSearchDocument>(PRODUCTS_INDEX);
    const filter = buildMeiliFilters(params);
    const sort = buildMeiliSort(params.orderby, Boolean(params.q));

    const result = await index.search(params.q ?? "", {
      filter: filter.length > 0 ? filter : undefined,
      sort,
      page,
      hitsPerPage: limit,
    });

    const total = result.totalHits ?? result.hits.length;
    const totalPages = result.totalPages ?? Math.max(1, Math.ceil(total / limit));

    return {
      ids: result.hits.map((hit) => hit.id),
      total,
      totalPages: Math.max(1, totalPages),
    };
  } catch (error) {
    if (isMeilisearchUnavailableError(error) || isMissingMeiliIndexError(error)) {
      return null;
    }
    throw error;
  }
}

export async function searchProducts(
  params: ProductSearchParams = {},
): Promise<ProductSearchResponse> {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.max(1, Math.min(48, params.limit ?? 12));
  const tokenGroups = params.q ? expandPersianTokens(params.q) : [];

  const [rows, meiliResult] = await Promise.all([
    prisma.product.findMany({
      include: {
        colorways: true,
        variants: { orderBy: { size: "asc" } },
      },
      orderBy: [{ popularity: "desc" }, { createdAt: "desc" }],
    }),
    tryMeilisearchQuery(params, page, limit),
  ]);

  const prepared = rows.map(prepareProduct);
  const facets = computeFacets(prepared, params, tokenGroups);

  if (meiliResult) {
    const byId = new Map(prepared.map((item) => [item.dto.id, item.dto]));
    const hits = meiliResult.ids
      .map((id) => byId.get(id))
      .filter((item): item is ProductHitDTO => Boolean(item));

    return {
      hits,
      total: meiliResult.total,
      page,
      totalPages: meiliResult.totalPages,
      engine: "meilisearch",
      facets,
    };
  }

  const filtered = prepared.filter((item) => matchesPreparedProduct(item, params, tokenGroups));
  const sorted = sortPreparedProducts(filtered, params.orderby, tokenGroups);

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const hits = sorted.slice(start, start + limit).map((item) => item.dto);

  return {
    hits,
    total,
    page: safePage,
    totalPages,
    engine: "prisma",
    facets,
  };
}
