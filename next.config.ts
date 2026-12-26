import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  serverExternalPackages: ["playwright-core", "@sparticuz/chromium"],
  // The moodboard PDF needs this browser and these fonts, which tracing can't see.
  outputFileTracingIncludes: {
    "/api/v1/**": [
      "./node_modules/@sparticuz/chromium/bin/**",
      "./public/fonts/moodboard/**",
    ],
  },
  experimental: {
    webpackBuildWorker: false,
  },
};

export default nextConfig;

