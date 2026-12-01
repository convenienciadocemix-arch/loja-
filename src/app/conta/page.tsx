import type { Metadata } from "next";
import { Suspense } from "react";
import { ContaApp } from "@/components/loja/ContaApp";
import "../loja.css";
import "../cabecalho.css";
import "./conta.css";

export const metadata: Metadata = {
  title: "Minha Conta",
  description: "Acesse sua conta, acompanhe seus pedidos e sua lista de desejos na loja.",
  robots: { index: false, follow: true },
  alternates: { canonical: "/conta/" },
};

export default function ContaPage() {
  return (
    <Suspense>
      <ContaApp />
    </Suspense>
  );
}
