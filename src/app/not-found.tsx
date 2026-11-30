import type { Metadata } from "next";
import Link from "next/link";
import "./loja.css";
import "./cabecalho.css";
import "./conta/conta.css";
import "./institucional.css";
import { MolduraPagina } from "@/components/loja/MolduraPagina";

export const metadata: Metadata = { title: "Página não encontrada", robots: { index: false, follow: true } };

/** Endereço inexistente: responde 404 (não 200) com caminhos de volta para a loja. */
export default function NaoEncontrada() {
  return (
    <MolduraPagina>
      <section className="pi-topo nf">
        <span className="pi-kicker">Erro 404</span>
        <h1>Página não encontrada</h1>
        <p>O endereço pode ter mudado ou o produto saiu da loja. Veja os produtos disponíveis ou volte para o início.</p>
        <div className="nf-acoes">
          <Link href="/produtos" className="nf-btn ouro">
            Ver todos os produtos
          </Link>
          <Link href="/" className="nf-btn">
            Ir para o início
          </Link>
        </div>
      </section>
    </MolduraPagina>
  );
}
