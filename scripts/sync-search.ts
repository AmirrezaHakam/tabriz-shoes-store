import { loadEnvConfig } from "@next/env";
import { PrismaClient } from "@prisma/client";
import {
  buildProductSearchDocument,
  createMeilisearchClient,
  getMeilisearchHost,
  indexProducts,
  isMeilisearchUnavailableError,
  prepareProductsIndex,
  PRODUCTS_INDEX,
} from "../lib/meilisearch";

// Load .env before PrismaClient reads DATABASE_URL.
loadEnvConfig(process.cwd(), true, { info: () => {}, error: console.error });

const prisma = new PrismaClient();

async function syncSearch(): Promise<void> {
  const products = await prisma.product.findMany({
    include: { colorways: true, variants: true },
    orderBy: { popularity: "desc" },
  });

  if (products.length === 0) {
    console.warn("⚠ No products found in SQLite. Run `npm run db:seed` first.");
    return;
  }

  const documents = products.map(buildProductSearchDocument);

  try {
    const index = await prepareProductsIndex(createMeilisearchClient());
    await indexProducts(index, documents);

    console.log(`✓ Search index "${PRODUCTS_INDEX}" synced.`);
    console.log(`  Host:     ${getMeilisearchHost()}`);
    console.log(`  Documents: ${documents.length}`);
  } catch (error) {
    if (!isMeilisearchUnavailableError(error)) {
      throw error;
    }

    console.warn("⚠ Meilisearch is not reachable — search sync skipped.");
    console.warn(`  Host: ${getMeilisearchHost()}`);
    console.warn("  Start it locally, for example:");
    console.warn("    docker run --rm -p 7700:7700 getmeili/meilisearch:latest");
    console.warn("  Then run `npm run search:sync` again.");
    console.warn("  The SQLite catalog is unaffected; the storefront will use DB queries until then.");
  }
}

syncSearch()
  .catch((error: unknown) => {
    console.error("✗ Search sync failed.");
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
