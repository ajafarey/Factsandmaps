import type { NextConfig } from "next";

const isCapacitorStaticBuild = process.env.CAPACITOR_BUILD === "true";

const nextConfig: NextConfig = {
  // Enable static export only when building an offline Capacitor bundle
  // (paired with NEXT_PUBLIC_API_BASE_URL pointing to your deployed Next.js backend).
  ...(isCapacitorStaticBuild
    ? {
        output: "export",
        images: { unoptimized: true },
      }
    : {}),
  reactStrictMode: true,
};

export default nextConfig;
