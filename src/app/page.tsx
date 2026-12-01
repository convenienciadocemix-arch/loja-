import type { Metadata } from "next";
import { LojaApp } from "@/components/loja/LojaApp";
import { Rodape } from "@/components/loja/Rodape";
import { vitrinePublica } from "@/lib/loja-dados";
import "./loja.css";
import "./vitrine.css";
import "./cabecalho.css";

export const metadata: Metadata = {
  title: { absolute: "Conveniência Doce Mix | Doces, sorvetes e conveniência em Francisco Morato" },
  alternates: { canonical: "/" },
};

/** Página inicial: a vitrine chega pronta do servidor (seções editáveis no painel) e o rodapé. */
export default async function LojaPage() {
  const v = await vitrinePublica();
  return (
    <>
      <LojaApp inicial={v} />
      <Rodape />
    </>
  );
}
