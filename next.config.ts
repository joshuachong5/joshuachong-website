import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/circuit", destination: "/", permanent: true },
      { source: "/cmu-racing", destination: "/", permanent: true },
    ];
  },
};

export default nextConfig;
