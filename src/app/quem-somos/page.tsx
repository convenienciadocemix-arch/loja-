import type { Metadata } from "next";
import "../cabecalho.css";
import "../loja.css";
import "../vitrine.css";
import "../conta/conta.css";
import "../institucional.css";
import { lerMarca, vitrinePublica } from "@/lib/loja-dados";
import { Conteudo } from "./Conteudo";

export async function generateMetadata(): Promise<Metadata> {
  const m = await lerMarca();
  return { title: m.sobre.titulo || "Quem somos", description: m.descricao, alternates: { canonical: "/quem-somos/" } };
}

export default async function PaginaQuemSomos() {
  return <Conteudo v={await vitrinePublica()} />;
}
