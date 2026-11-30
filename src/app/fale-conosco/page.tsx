import type { Metadata } from "next";
import "../cabecalho.css";
import "../loja.css";
import "../vitrine.css";
import "../conta/conta.css";
import "../institucional.css";
import { vitrinePublica } from "@/lib/loja-dados";
import { Conteudo } from "./Conteudo";

export const metadata: Metadata = {
  title: "Fale conosco",
  description: "Atendimento da loja: WhatsApp, telefone e e-mail.",
  alternates: { canonical: "/fale-conosco" },
};

export default async function PaginaFaleConosco() {
  return <Conteudo v={await vitrinePublica()} />;
}
