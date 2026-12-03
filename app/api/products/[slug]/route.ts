import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseCatalogImages } from "@/lib/catalog";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;

    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        colorways: { orderBy: { name: "asc" } },
        variants: {
          select: {
            id: true,
            colorwayId: true,
            sku: true,
            size: true,
            stockQty: true,
            storeStockQty: true,
          },
          orderBy: { size: "asc" },
        },
      },
    });

    if (!product) {
      return NextResponse.json({ error: "محصول یافت نشد." }, { status: 404 });
    }

    const relatedRows = await prisma.product.findMany({
      where: {
        id: { not: product.id },
        audience: product.audience,
        category: product.category,
      },
      take: 4,
      orderBy: [{ featured: "desc" }, { popularity: "desc" }, { createdAt: "desc" }],
      include: {
        colorways: { take: 1, orderBy: { name: "asc" } },
        variants: { select: { size: true, stockQty: true } },
      },
    });

    const relatedProducts = relatedRows.map((row) => {
      const firstColorway = row.colorways[0];
      const images = firstColorway ? parseCatalogImages(firstColorway.imagesJson) : [];
      return {
        id: row.id,
        slug: row.slug,
        title: row.title,
        subtitle: row.subtitle,
        audience: row.audience,
        category: row.category,
        material: row.material,
        priceIrt: row.priceIrt,
        compareAtIrt: row.compareAtIrt,
        inStock: row.inStock,
        image: images[0] ?? null,
        hexCode: firstColorway?.hexCode ?? "#87986A",
        sizes: [...new Set(row.variants.map((v) => v.size))].sort((a, b) => a - b),
      };
    });

    return NextResponse.json({
      product: {
        ...product,
        createdAt: product.createdAt.toISOString(),
        colorways: product.colorways.map((cw) => ({
          id: cw.id,
          productId: cw.productId,
          name: cw.name,
          hexCode: cw.hexCode,
          images: parseCatalogImages(cw.imagesJson),
        })),
        variants: product.variants,
      },
      relatedProducts,
    });
  } catch (error) {
    console.error("[GET /api/products/[slug]]", error);
    return NextResponse.json({ error: "خطای داخلی سرور." }, { status: 500 });
  }
}
