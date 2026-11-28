import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./lib/i18n.ts");

const nextConfig: NextConfig = {
  // The tunnel host differs from localhost; allow it for dev-only resources.
  allowedDevOrigins: ["*.trycloudflare.com"],
  // A lockfile further up the tree confuses root inference; this repo is the root.
  outputFileTracingRoot: process.cwd(),
  // The floating dev badge overlaps the teacher bar on the demo tablet.
  devIndicators: false,
  // Lets a production build run next to the dev server (NEXT_DIST_DIR=.next-build pnpm build).
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
};

export default withNextIntl(nextConfig);
