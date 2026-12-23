import type { NextConfig } from "next";
import { API_URL } from "./lib/api";

const config: NextConfig = {
  // Lets a phone on the same Wi-Fi open the dev server through the PC's LAN address, as in SAMA.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.20.10.*"],
  // The SDK ships TypeScript.
  transpilePackages: ["@ybrand/sdk"],
  // See lib/api.ts.
  rewrites: async () =>
    process.env.NODE_ENV === "development"
      ? [{ source: "/dev-api/:path*", destination: `${API_URL}/:path*` }]
      : [],
};

export default config;
