import type { MetadataRoute } from "next";
import { emPromocao } from "@/lib/loja-tipos";
import { INSTITUCIONAL } from "@/lib/redes";
import { absoluta } from "@/lib/seo";
import { urlCategoria, urlProduto } from "@/lib/urls";
import { vitrinePublica } from "@/lib/vitrine-servidor";

export const dynamic = "force-dynamic";

/** sitemap.xml: só páginas reais e indexáveis (início, listas, categorias com produtos, produtos e institucionais). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const v = await vitrinePublica();
  const agora = new Date();
  const fixas: MetadataRoute.Sitemap = [
    { url: absoluta("/"), lastModified: agora, changeFrequency: "daily", priority: 1 },
    { url: absoluta("/produtos"), lastModified: agora, changeFrequency: "daily", priority: 0.9 },
    ...(v.produtos.some(emPromocao) ? [{ url: absoluta("/ofertas"), lastModified: agora, changeFrequency: "daily" as const, priority: 0.8 }] : []),
    { url: absoluta("/mais-vendidos"), lastModified: agora, changeFrequency: "weekly", priority: 0.7 },
    { url: absoluta("/rastrear"), changeFrequency: "yearly", priority: 0.3 },
  ];
  const categorias = v.categorias
    .filter((c) => v.produtos.some((p) => p.categorias.includes(c.id)))
    .map((c) => ({ url: absoluta(urlCategoria(c.slug || c.id)), lastModified: agora, changeFrequency: "weekly" as const, priority: 0.8 }));
  const produtos = v.produtos.map((p) => ({
    url: absoluta(urlProduto(p.slug)),
    lastModified: p.criado ? new Date(p.criado) : agora,
    changeFrequency: "weekly" as const,
    priority: 0.8,
    images: p.imagens.slice(0, 4).map(absoluta),
  }));
  const institucionais = INSTITUCIONAL.map((p) => ({ url: absoluta(p.href), changeFrequency: "yearly" as const, priority: 0.4 }));
  return [...fixas, ...categorias, ...produtos, ...institucionais];
}
