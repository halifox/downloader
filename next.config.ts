import type { NextConfig } from "next";
import { pagePath, languages } from "./lib/site-pages";
import { twitterReferrerPolicy } from "./lib/x-playback";

const nextConfig: NextConfig = {
  async headers() {
    return languages.map((language) => ({
      source: pagePath("twitter", language),
      headers: [{ key: "Referrer-Policy", value: twitterReferrerPolicy }],
    }));
  },
  async redirects() {
    return [
      { source: "/en", destination: "/", permanent: true },
      { source: "/en/twitter", destination: "/twitter", permanent: true },
      { source: "/en/instagram", destination: "/instagram", permanent: true },
    ];
  },
};

export default nextConfig;
