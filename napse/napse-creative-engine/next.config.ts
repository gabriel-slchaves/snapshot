import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["playwright"],
  poweredByHeader: false
};

export default nextConfig;
