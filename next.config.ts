import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.r2.cloudflarestorage.com",
      },
      {
        protocol: "https",
        hostname: "**.r2.dev",
      },
    ],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24, // 24 hours
  },
  experimental: {
    optimizePackageImports: [
      "@react-email/components",
      "recharts",
      "framer-motion",
      "@radix-ui/react-dialog",
    ],
  },
};

export default nextConfig;
