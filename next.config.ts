import type { NextConfig } from "next";
import { resolve } from "node:path";

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  allowedDevOrigins: ["127.0.0.1", "*.e2b.app"],
  devIndicators: false,
  // Harness only. `npm run dev:pg` sets BARAACTION_PG_STUB=1 to run the real
  // routes against a local PostgreSQL engine (see e2e-harness/pglite-driver.cjs);
  // the alias below swaps the hosted driver for it. Without the variable —
  // which is every normal build and every deployment — this config is empty.
  webpack: (config) => {
    if (process.env.BARAACTION_PG_STUB === "1") {
      config.resolve.alias["@neondatabase/serverless"] = resolve(
        __dirname,
        "e2e-harness/pglite-driver.cjs"
      );
    }
    return config;
  },
};

export default nextConfig;
