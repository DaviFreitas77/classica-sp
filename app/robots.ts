/**
 * app/robots.ts
 *
 * Generates robots.txt served at /robots.txt.
 * Disallows admin and API routes; allows everything else.
 */

import type { MetadataRoute } from "next";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://classicasp.com.br";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/pt/admin/", "/en/admin/"],
      },
    ],
    sitemap: `${APP_URL}/sitemap.xml`,
    host: APP_URL,
  };
}
