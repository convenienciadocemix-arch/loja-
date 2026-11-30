import type { Metadata } from "next";
import "../cabecalho.css";
import "../loja.css";
import "../vitrine.css";
import "../conta/conta.css";
import "../institucional.css";
import { PaginaInstitucional } from "@/components/loja/PaginaInstitucional";
import { lerMarca } from "@/lib/loja-dados";
import { jsonLd } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { vitrinePublica } from "@/lib/vitrine-servidor";

export async function generateMetadata(): Promise<Metadata> {
  const m = await lerMarca();
  return { title: m.sobre.titulo || "Quem somos", description: m.descricao, alternates: { canonical: "/quem-somos" } };
}

export const dynamic = "force-dynamic";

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

export default async function PaginaQuemSomos() {
  const [v, m] = await Promise.all([vitrinePublica(), lerMarca()]);
  const sobreLd = { "@context": "https://schema.org", "@type": "AboutPage", url: `${SITE.url}/quem-somos`, about: { "@id": `${SITE.url}/#organizacao` } };
  return (
    <PaginaInstitucional inicial={v} kicker="Nossa história" titulo={m.sobre.titulo || "Quem somos"} resumo={m.descricao}>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(sobreLd)} />
      <Texto texto={m.sobre.texto} />
    </PaginaInstitucional>
  );
}
