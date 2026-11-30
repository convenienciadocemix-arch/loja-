"use client";

import { PaginaInstitucional } from "@/components/loja/PaginaInstitucional";
import { jsonLd } from "@/lib/seo";
import { SITE } from "@/lib/site";
import type { Vitrine } from "@/lib/loja-dados";
import { useMarca } from "@/components/loja/MarcaContexto";
/** Texto do "Quem somos" (Marca e rodapé): parágrafos separados por linha em branco, "## " vira subtítulo e "- " vira lista. */
function Texto({ texto }: { texto: string }) {
  const blocos = texto.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  return blocos.map((b, i) => {
    if (b.startsWith("## ")) return <h2 key={i}>{b.slice(3)}</h2>;
    const linhas = b.split("\n");
    if (linhas.every((l) => l.trim().startsWith("- ")))
      return (
        <ul key={i}>
          {linhas.map((l) => (
            <li key={l}>{l.trim().slice(2)}</li>
          ))}
        </ul>
      );
    return <p key={i}>{b}</p>;
  });
}

export function Conteudo({ v }: { v: Vitrine }) {
  const m = useMarca();
  const sobreLd = { "@context": "https://schema.org", "@type": "AboutPage", url: `${SITE.url}/quem-somos`, about: { "@id": `${SITE.url}/#organizacao` } };
  return (
    <PaginaInstitucional inicial={v} kicker="Nossa história" titulo={m.sobre.titulo || "Quem somos"} resumo={m.descricao}>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(sobreLd)} />
      <Texto texto={m.sobre.texto} />
    </PaginaInstitucional>
  );
}
