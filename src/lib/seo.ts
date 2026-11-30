import { comDdi, faviconDe, type Marca } from "./marca";
import { SITE } from "./site";

export const absoluta = (caminho: string) => (caminho.startsWith("http") ? caminho : `${SITE.url}${caminho.startsWith("/") ? "" : "/"}${caminho}`);

/** Quem vende, com as redes oficiais (sameAs) para o Google ligar a loja à marca. Só entra o que está preenchido. */
export function organizacao(m: Marca) {
  const fone = m.contato.telefone || m.contato.whatsapp;
  const telefone = fone ? `+${comDdi(fone)}` : undefined;
  const sameAs = Object.values(m.redes).filter((r) => r.trim());
  return {
    "@type": "Organization",
    "@id": `${SITE.url}/#organizacao`,
    name: m.nome,
    url: SITE.url,
    logo: absoluta(m.logo.tipo === "imagem" && m.logo.imagem ? m.logo.imagem : faviconDe(m)),
    ...(m.contato.email ? { email: m.contato.email } : {}),
    ...(telefone ? { telephone: telefone } : {}),
    ...(m.contato.endereco ? { address: { "@type": "PostalAddress", streetAddress: m.contato.endereco, addressCountry: "BR" } } : {}),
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
        url: SITE.url,
        name: m.nome,
        inLanguage: "pt-BR",
        publisher: { "@id": `${SITE.url}/#organizacao` },
        potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${SITE.url}/produtos?busca={busca}` }, "query-input": "required name=busca" },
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
