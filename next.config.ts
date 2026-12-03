import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the native libSQL / Prisma adapter out of the server bundle.
  serverExternalPackages: ["@libsql/client", "@prisma/adapter-libsql"],
  // Phase 1 uses classic dynamic rendering for the DB-backed dashboard.
  // Cache Components / PPR can be enabled in a later phase once the
  // storefront's caching boundaries are designed.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
