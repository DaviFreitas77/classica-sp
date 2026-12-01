import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "osesp.art.br" },
      { protocol: "https", hostname: "**.theatromunicipal.org.br" },
      { protocol: "https", hostname: "**.theatrosaopedro.org.br" },
      { protocol: "https", hostname: "culturaartistica.com.br" },
      { protocol: "https", hostname: "culturaartistica.org" },
      { protocol: "https", hostname: "**.supabase.co" },
      { protocol: "https", hostname: "**.supabase.in" },
    ],
  },
};

export default withNextIntl(nextConfig);
