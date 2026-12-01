import type { Metadata } from "next";
import "../cabecalho.css";
import "../loja.css";
import "../vitrine.css";
import "../conta/conta.css";
import "../institucional.css";
import { vitrinePublica } from "@/lib/loja-dados";
import { Conteudo } from "./Conteudo";

export const metadata: Metadata = {
  title: "Política de privacidade",
  description: "Como a loja coleta, usa e protege os seus dados pessoais, conforme a LGPD.",
  alternates: { canonical: "/politica-de-privacidade/" },
};

export default async function PaginaPrivacidade() {
  return <Conteudo v={await vitrinePublica()} />;
}
