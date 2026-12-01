import type { Metadata } from "next";
import "../cabecalho.css";
import "../loja.css";
import "../conta/conta.css";
import "./carrinho.css";
import { CarrinhoApp } from "@/components/loja/CarrinhoApp";

export const metadata: Metadata = {
  title: "Carrinho",
  description: "Revise os itens do seu carrinho, calcule o frete, aplique cupons de desconto e finalize sua compra com segurança.",
  robots: { index: false, follow: true },
  alternates: { canonical: "/carrinho/" },
};

export default function PaginaCarrinho() {
  return <CarrinhoApp />;
}
