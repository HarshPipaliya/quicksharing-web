import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const pairingApiOrigin = process.env.PAIRING_API_ORIGIN?.trim() || "http://127.0.0.1:4000";
const localHosts = Object.values(networkInterfaces()).flatMap((addresses) =>
  (addresses ?? []).filter(({ family }) => family === "IPv4").map(({ address }) => address),
);

const nextConfig: NextConfig = {
  devIndicators: false,
  allowedDevOrigins: siteUrl ? [...localHosts, new URL(siteUrl).hostname] : localHosts,
  cacheComponents: true,
  partialPrefetching: true,
  async rewrites() {
    return [{
      source: "/socket.io",
      destination: new URL("/socket.io/", pairingApiOrigin).href,
    }];
  },
};

export default nextConfig;
