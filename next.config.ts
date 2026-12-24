import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/en", destination: "/", permanent: true },
      { source: "/en/twitter", destination: "/twitter", permanent: true },
      { source: "/en/instagram", destination: "/instagram", permanent: true },
    ];
  },
};

export default nextConfig;
