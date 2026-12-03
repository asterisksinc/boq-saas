import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  serverExternalPackages: ["playwright-core"],
  experimental: {
    webpackBuildWorker: false,
  },
};

export default nextConfig;

