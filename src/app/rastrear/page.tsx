import type { Metadata } from "next";
import { Suspense } from "react";
import { RastrearApp } from "@/components/loja/RastrearApp";
import "../loja.css";
import "../cabecalho.css";
import "../conta/conta.css";

export const metadata: Metadata = {
  title: "Rastrear Pedido",
  description: "Consulte o andamento do seu pedido na base dos Correios ou identifique a transportadora automaticamente pelo código de rastreio.",
  alternates: { canonical: "/rastrear/" },
};

export default function RastrearPage() {
  return (
    <Suspense>
      <RastrearApp />
    </Suspense>
  );
}
