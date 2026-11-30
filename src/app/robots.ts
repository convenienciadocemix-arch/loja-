import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

/** robots.txt: tudo liberado, menos o painel, a API e as páginas pessoais (carrinho e conta). */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/carrinho", "/conta"] }],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
