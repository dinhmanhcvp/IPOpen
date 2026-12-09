import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // node:sqlite là module có sẵn của Node; không đóng gói vào bundle
  serverExternalPackages: [],
  allowedDevOrigins: ["*"],
};
export default nextConfig;
