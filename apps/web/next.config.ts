import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@freus/templates"],
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
};

export default config;
