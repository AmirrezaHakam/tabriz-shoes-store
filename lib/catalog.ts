/**
 * Centralised catalog vocabulary shared by the seed script, the data layer and
 * (later) the storefront UI. SQLite stores these as strings, so this module is
 * the single source of truth for the allowed Persian values.
 */

export const AUDIENCES = ["مردانه", "زنانه", "بچگانه"] as const;
export type Audience = (typeof AUDIENCES)[number];

export const CATEGORIES = ["کتونی", "اسپورت", "مجلسی", "بوت", "صندل"] as const;
export type Category = (typeof CATEGORIES)[number];

export const MATERIALS = ["چرم طبیعی", "جیر", "مش تنفسی", "چرم مصنوعی"] as const;
export type Material = (typeof MATERIALS)[number];

export const SHOE_SHAPES = ["oxford", "boot", "sneaker", "sport", "sandal"] as const;
export type ShoeShape = (typeof SHOE_SHAPES)[number];

export type ShoeAngle = "side" | "top";

export const SIZE_RANGE_BY_AUDIENCE: Record<Audience, readonly [number, number]> = {
  مردانه: [40, 45],
  زنانه: [36, 41],
  بچگانه: [26, 35],
};

export const ILLUSTRATION_BY_CATEGORY: Record<Category, ShoeShape> = {
  کتونی: "sneaker",
  اسپورت: "sport",
  مجلسی: "oxford",
  بوت: "boot",
  صندل: "sandal",
};

export const PLACEHOLDER_IMAGE_PREFIX = "placeholder://";

export type CatalogImage = {
  url: string;
  alt: string;
  angle: ShoeAngle;
};

export type CatalogColorway = {
  /** Short stable code used inside SKUs, e.g. "BK". */
  code: string;
  name: string;
  hexCode: string;
  stockQty: number;
  storeStockQty: number;
  images: CatalogImage[];
};

export type CatalogProduct = {
  slug: string;
  skuCode: string;
  title: string;
  subtitle: string;
  description: string;
  audience: Audience;
  category: Category;
  material: Material;
  tags: string[];
  priceIrt: number;
  compareAtIrt: number | null;
  inStock: boolean;
  featured: boolean;
  popularity: number;
  isPlaceholder: boolean;
  sizes: number[];
  colorways: CatalogColorway[];
};

export type CatalogFile = {
  schemaVersion: number;
  /** Human-readable note shown in the verification dashboard / docs. */
  note: string;
  products: CatalogProduct[];
};

export function getSizesForAudience(audience: Audience): number[] {
  const [min, max] = SIZE_RANGE_BY_AUDIENCE[audience];
  return Array.from({ length: max - min + 1 }, (_, index) => min + index);
}

export function isAudience(value: string): value is Audience {
  return (AUDIENCES as readonly string[]).includes(value);
}

export function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}

export function isMaterial(value: string): value is Material {
  return (MATERIALS as readonly string[]).includes(value);
}

export function isPlaceholderImage(src: string): boolean {
  return src.startsWith(PLACEHOLDER_IMAGE_PREFIX);
}

/** Safely parses the JSON stored in `Colorway.imagesJson`. */
export function parseCatalogImages(imagesJson: string): CatalogImage[] {
  try {
    const parsed: unknown = JSON.parse(imagesJson);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.flatMap((image): CatalogImage[] => {
      if (!image || typeof image !== "object") {
        return [];
      }

      const candidate = image as Record<string, unknown>;
      if (typeof candidate.url !== "string" || typeof candidate.alt !== "string") {
        return [];
      }

      const angle = candidate.angle === "top" ? "top" : "side";
      return [{ url: candidate.url, alt: candidate.alt, angle }];
    });
  } catch {
    return [];
  }
}

/** Parses "placeholder://sneaker/side" into its shape + angle parts. */
export function parsePlaceholderImage(src: string): {
  shape: ShoeShape | null;
  angle: ShoeAngle | null;
} {
  if (!isPlaceholderImage(src)) {
    return { shape: null, angle: null };
  }

  const [rawShape, rawAngle] = src
    .slice(PLACEHOLDER_IMAGE_PREFIX.length)
    .split("/")
    .map((part) => part.trim().toLowerCase());

  const shape = (SHOE_SHAPES as readonly string[]).includes(rawShape)
    ? (rawShape as ShoeShape)
    : null;
  const angle = rawAngle === "side" || rawAngle === "top" ? rawAngle : null;

  return { shape, angle };
}
