import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailClient, type ProductDetailDTO } from "@/components/ProductDetailClient";
import { parseCatalogImages } from "@/lib/catalog";
import { prisma } from "@/lib/prisma";
import { searchProducts, type ProductHitDTO } from "@/lib/product-search";
import { storeConfig } from "@/lib/store-config";

type PageProps = { params: Promise<{ slug: string }> };

async function getProduct(slug: string) {
  return prisma.product.findUnique({
    where: { slug },
    include: {
      colorways: { orderBy: { name: "asc" } },
      variants: {
        select: { id: true, colorwayId: true, sku: true, size: true, stockQty: true, storeStockQty: true },
        orderBy: { size: "asc" },
      },
    },
  });
}

async function getRelatedProducts(productId: string, audience: string): Promise<ProductHitDTO[]> {
  const [sameAudience, fallbackPopular] = await Promise.all([
    searchProducts({ audience, limit: 8, orderby: "popular" }),
    searchProducts({ limit: 8, orderby: "popular" }),
  ]);

  const seen = new Set<string>([productId]);
  const related: ProductHitDTO[] = [];

  for (const candidate of [...sameAudience.hits, ...fallbackPopular.hits]) {
    if (seen.has(candidate.id)) continue;
    seen.add(candidate.id);
    related.push(candidate);
    if (related.length === 4) break;
  }

  return related;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "محصول یافت نشد" };
  return {
    title: product.title,
    description: product.subtitle || product.description.slice(0, 160),
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const relatedProducts = await getRelatedProducts(product.id, product.audience);

  const dto: ProductDetailDTO = {
    id: product.id,
    slug: product.slug,
    skuCode: product.skuCode,
    title: product.title,
    subtitle: product.subtitle,
    description: product.description,
    audience: product.audience as ProductDetailDTO["audience"],
    category: product.category,
    material: product.material,
    tagsJson: product.tagsJson,
    priceIrt: product.priceIrt,
    compareAtIrt: product.compareAtIrt,
    inStock: product.inStock,
    featured: product.featured,
    popularity: product.popularity,
    isPlaceholder: product.isPlaceholder,
    colorways: product.colorways.map((cw) => ({
      id: cw.id,
      productId: cw.productId,
      name: cw.name,
      hexCode: cw.hexCode,
      images: parseCatalogImages(cw.imagesJson),
    })),
    variants: product.variants,
  };

  const firstImage = dto.colorways[0]?.images[0]?.url;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    sku: product.skuCode,
    brand: { "@type": "Brand", name: storeConfig.name },
    image: firstImage && !firstImage.startsWith("placeholder://") ? [firstImage] : undefined,
    offers: {
      "@type": "Offer",
      priceCurrency: "IRT",
      price: product.priceIrt,
      availability: product.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `/product/${product.slug}`,
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Suspense
        fallback={
          <div className="grid gap-8 lg:grid-cols-[minmax(0,35fr)_minmax(0,65fr)] lg:gap-12">
            <div className="aspect-[4/5] w-full animate-pulse rounded-[10px] bg-sage-50/60" />
            <div className="space-y-4">
              <div className="h-8 w-2/3 animate-pulse rounded bg-sage-50" />
              <div className="h-5 w-1/3 animate-pulse rounded bg-sage-50" />
              <div className="h-32 w-full animate-pulse rounded bg-sage-50/50" />
            </div>
          </div>
        }
      >
        <ProductDetailClient product={dto} relatedProducts={relatedProducts} />
      </Suspense>
    </div>
  );
}
