import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site/utils";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/admin", "/en/admin", "/ar/admin", "/en/receipt", "/ar/receipt", "/api"] },
    ],
    sitemap: siteUrl("/sitemap.xml"),
  };
}
