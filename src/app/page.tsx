import type { Metadata } from "next";
import { LojaApp } from "@/components/loja/LojaApp";
import { Rodape } from "@/components/loja/Rodape";
import { vitrinePublica } from "@/lib/vitrine-servidor";
import "./loja.css";
import "./vitrine.css";
import "./cabecalho.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { alternates: { canonical: "/" } };

/** Página inicial: a vitrine chega pronta do servidor (seções editáveis no painel) e o rodapé. */
export default async function LojaPage() {
  const v = await vitrinePublica();
  return (
    <>
      <LojaApp inicial={v} />
      <Rodape v={v} />
    </>
  );
}
