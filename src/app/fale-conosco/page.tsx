import type { Metadata } from "next";
import "../cabecalho.css";
import "../loja.css";
import "../vitrine.css";
import "../conta/conta.css";
import "../institucional.css";
import { vitrinePublica } from "@/lib/loja-dados";
import { Conteudo } from "./Conteudo";

export const metadata: Metadata = {
  title: "Fale conosco: WhatsApp, telefone e endereço",
  description: "Fale com a Conveniência Doce Mix pelo WhatsApp (11) 94778-0740 ou visite a loja na Av. Jorge Amado, 475 - Jardim São João, Francisco Morato - SP.",
  alternates: { canonical: "/fale-conosco/" },
};

export default async function PaginaFaleConosco() {
  return <Conteudo v={await vitrinePublica()} />;
}
