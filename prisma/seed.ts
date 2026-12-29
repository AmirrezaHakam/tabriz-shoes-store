import { readFileSync } from "node:fs";
import { loadEnvConfig } from "@next/env";
import type { PrismaClient } from "@prisma/client";
import type { CatalogFile } from "../lib/catalog";

function readCatalog(): CatalogFile {
  const catalogPath = new URL("../data/catalog.json", import.meta.url);
  const catalog = JSON.parse(readFileSync(catalogPath, "utf8")) as CatalogFile;

  if (!Array.isArray(catalog.products) || catalog.products.length === 0) {
    throw new Error("data/catalog.json is empty or malformed. Expected a non-empty `products` array.");
  }

  return catalog;
}

async function seed(prisma: PrismaClient): Promise<void> {
  const catalog = readCatalog();

  let colorwayCount = 0;
  let variantCount = 0;

  for (const item of catalog.products) {
    const productData = {
      skuCode: item.skuCode,
      title: item.title,
      subtitle: item.subtitle,
      description: item.description,
      audience: item.audience,
      category: item.category,
      material: item.material,
      tagsJson: JSON.stringify(item.tags),
      priceIrt: item.priceIrt,
      compareAtIrt: item.compareAtIrt,
      inStock: item.inStock,
      featured: item.featured,
      popularity: item.popularity,
      isPlaceholder: item.isPlaceholder,
    };

    const product = await prisma.product.upsert({
      where: { slug: item.slug },
      create: { slug: item.slug, ...productData },
      update: productData,
    });

    for (const colorway of item.colorways) {
      const savedColorway = await prisma.colorway.upsert({
        where: {
          productId_name: {
            productId: product.id,
            name: colorway.name,
          },
        },
        create: {
          productId: product.id,
          name: colorway.name,
          hexCode: colorway.hexCode,
          imagesJson: JSON.stringify(colorway.images),
        },
        update: {
          hexCode: colorway.hexCode,
          imagesJson: JSON.stringify(colorway.images),
        },
      });

      colorwayCount += 1;

      for (const size of item.sizes) {
        await prisma.variant.upsert({
          where: { sku: `${item.skuCode}-${colorway.code}-${size}` },
          create: {
            productId: product.id,
            colorwayId: savedColorway.id,
            sku: `${item.skuCode}-${colorway.code}-${size}`,
            size,
            stockQty: colorway.stockQty,
            storeStockQty: colorway.storeStockQty,
          },
          update: {
            productId: product.id,
            colorwayId: savedColorway.id,
            size,
            stockQty: colorway.stockQty,
            storeStockQty: colorway.storeStockQty,
          },
        });

        variantCount += 1;
      }
    }
  }

  const [products, colorways, variants] = await Promise.all([
    prisma.product.count(),
    prisma.colorway.count(),
    prisma.variant.count(),
  ]);

  console.log("✓ Seed complete — کیف و کفش تبریز placeholder catalog");
  console.log(`  Products:  ${products}`);
  console.log(`  Colorways: ${colorways}`);
  console.log(`  Variants:  ${variants}`);
  console.log(`  Upserted in this run: ${catalog.products.length} products, ${colorwayCount} colorways, ${variantCount} variants`);
}

async function main(): Promise<void> {
  // Load .env before importing the shared client so it can pick SQLite or Turso.
  loadEnvConfig(process.cwd(), true, { info: () => {}, error: console.error });

  const { prisma } = await import("../lib/prisma");

  try {
    await seed(prisma);
  } catch (error: unknown) {
    console.error("✗ Seed failed.");
    console.error(error instanceof Error ? error.message : error);
    console.error("  Did you run `npx prisma migrate dev --name init` first?");
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

void main();
