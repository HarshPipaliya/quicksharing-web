import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const pairingApiOrigin = process.env.PAIRING_API_ORIGIN?.trim() || "http://127.0.0.1:4000";
const localHosts = Object.values(networkInterfaces()).flatMap((addresses) =>
  (addresses ?? []).filter(({ family }) => family === "IPv4").map(({ address }) => address),
);
const privateHosts = Array.from(new Set(localHosts.filter((host) =>
  /^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(host),
)));

const nextConfig: NextConfig = {
  devIndicators: false,
  env: {
    NEXT_PUBLIC_DEV_PAIRING_HOST: process.env.NODE_ENV === "development" && privateHosts.length === 1
      ? privateHosts[0] : "",
  },
  allowedDevOrigins: siteUrl ? [...localHosts, new URL(siteUrl).hostname] : localHosts,
  cacheComponents: true,
  partialPrefetching: true,
  async rewrites() {
    return [
      {
        source: "/socket.io",
        destination: new URL("/socket.io/", pairingApiOrigin).href,
      },
      // Sign-in, sending files and share links. Lets the website call the API without CORS.
      {
        source: "/api/:path*",
        destination: `${new URL(pairingApiOrigin).origin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
