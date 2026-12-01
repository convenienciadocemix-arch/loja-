import { comDdi, faviconDe, type Marca } from "./marca";
import { SITE } from "./site";

export const absoluta = (caminho: string) => (caminho.startsWith("http") ? caminho : `${SITE.url}${caminho.startsWith("/") ? "" : "/"}${caminho}`);

/** Endereço da marca ("Rua, nº - Bairro, Cidade - UF, CEP 00000-000") em campos do Schema.org. */
export function enderecoPostal(endereco: string) {
  const m = endereco.match(/^(.+?)\s+-\s+(.+?),\s*(.+?)\s+-\s+([A-Z]{2}),?\s*(?:CEP\s*)?(\d{5}-?\d{3})?$/);
  if (!m) return { "@type": "PostalAddress", streetAddress: endereco, addressCountry: "BR" };
  return {
    "@type": "PostalAddress",
    streetAddress: `${m[1]} - ${m[2]}`,
    addressLocality: m[3],
    addressRegion: m[4],
    ...(m[5] ? { postalCode: m[5] } : {}),
    addressCountry: "BR",
  };
}

/** Link do Google Maps para o endereço da loja. */
export const linkMapa = (endereco: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}`;

/**
 * A loja (ConvenienceStore, um tipo de LocalBusiness/Organization) com dados reais da marca: nome, endereço, telefone,
 * mapa, pagamentos e redes oficiais (sameAs). Sem horário de funcionamento enquanto o horário de fechamento não for
 * confirmado, e sem nota/avaliações (não há avaliações reais publicadas).
 */
export function organizacao(m: Marca) {
  const fone = m.contato.telefone || m.contato.whatsapp;
  const telefone = fone ? `+${comDdi(fone)}` : undefined;
  const sameAs = Object.values(m.redes).filter((r) => r.trim());
  const logo = absoluta(m.logo.tipo === "imagem" && m.logo.imagem ? m.logo.imagem : faviconDe(m));
  return {
    "@type": "ConvenienceStore",
    "@id": `${SITE.url}/#organizacao`,
    name: m.nome,
    url: `${SITE.url}/`,
    logo,
    image: [absoluta(m.previa || "/marca/previa.jpg"), logo],
    description: m.descricao,
    ...(m.contato.email ? { email: m.contato.email } : {}),
    ...(telefone ? { telephone: telefone } : {}),
    ...(m.contato.endereco ? { address: enderecoPostal(m.contato.endereco), hasMap: linkMapa(m.contato.endereco) } : {}),
    areaServed: { "@type": "City", name: "Francisco Morato" },
    currenciesAccepted: "BRL",
    paymentAccepted: "Pix, cartão de débito, cartão de crédito",
    ...(sameAs.length ? { sameAs } : {}),
    ...(telefone || m.contato.email
      ? { contactPoint: [{ "@type": "ContactPoint", contactType: "customer service", ...(telefone ? { telephone: telefone } : {}), ...(m.contato.email ? { email: m.contato.email } : {}), availableLanguage: "Portuguese", areaServed: "BR" }] }
      : {}),
  };
}

export function siteJsonLd(m: Marca) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      organizacao(m),
      {
        "@type": "WebSite",
        "@id": `${SITE.url}/#site`,
        url: `${SITE.url}/`,
        name: m.nome,
        inLanguage: "pt-BR",
        publisher: { "@id": `${SITE.url}/#organizacao` },
        potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${SITE.url}/produtos/?busca={busca}` }, "query-input": "required name=busca" },
      },
    ],
  };
}

export function trilhaJsonLd(itens: { nome: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: itens.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.nome, item: absoluta(it.url) })),
  };
}

/** Texto seguro para <script type="application/ld+json"> (impede fechar a tag com "</script>"). */
export const jsonLd = (dados: unknown) => ({ __html: JSON.stringify(dados).replace(/</g, "\\u003c") });

/** Product + Offer com os dados da vitrine (preço e estoque atuais). Sem avaliações: não há avaliações reais. */
export function produtoJsonLd(p: {
  id: string; slug: string; nome: string; descricao?: string; descricaoCurta?: string; imagens: string[]; marca?: string;
  preco: number | null; precoPromo?: number | null; promoDe?: string; promoAte?: string; situacao?: string; gerenciarEstoque?: boolean;
  estoque?: number | null; permitirEncomenda?: boolean;
}, categoria: string | undefined, preco: number | null, emPromo: boolean) {
  const url = absoluta(`/produto/${p.slug}/`);
  const esgotado = p.situacao === "esgotado" || (p.gerenciarEstoque && typeof p.estoque === "number" && p.estoque <= 0 && !p.permitirEncomenda);
  const texto = (p.descricao || p.descricaoCurta || p.nome).replace(/\s+/g, " ").trim();
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.nome,
    description: texto.slice(0, 5000),
    image: p.imagens.map(absoluta),
    sku: p.id,
    url,
    ...(p.marca ? { brand: { "@type": "Brand", name: p.marca } } : {}),
    ...(categoria ? { category: categoria } : {}),
    ...(preco !== null
      ? {
          offers: {
            "@type": "Offer",
            url,
            priceCurrency: "BRL",
            price: (preco / 100).toFixed(2),
            availability: esgotado ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
            itemCondition: "https://schema.org/NewCondition",
            seller: { "@id": `${SITE.url}/#organizacao` },
            ...(emPromo && p.promoAte ? { priceValidUntil: p.promoAte } : {}),
          },
        }
      : {}),
  };
}
