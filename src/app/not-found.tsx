import type { Metadata } from "next";
import Link from "next/link";
import "./loja.css";
import "./cabecalho.css";
import "./conta/conta.css";
import "./institucional.css";
import { MolduraPagina } from "@/components/loja/MolduraPagina";
import { CATEGORIAS } from "@/lib/catalogo-inicial";
import { slugify } from "@/lib/loja-tipos";
import { linkWhatsapp, MARCA_PADRAO } from "@/lib/marca";
import { urlCategoria } from "@/lib/urls";

export const metadata: Metadata = { title: "Página não encontrada", robots: { index: false, follow: true } };

/** Endereço inexistente: o servidor responde 404 (não 200) e a página oferece busca, categorias e WhatsApp. */
export default function NaoEncontrada() {
  const zap = MARCA_PADRAO.contato.whatsapp;
  return (
    <MolduraPagina>
      <section className="pi-topo nf">
        <span className="pi-kicker">Erro 404</span>
        <h1>Página não encontrada</h1>
        <p>O endereço pode ter mudado ou o produto saiu da loja. Procure o que você queria ou escolha uma categoria.</p>
        <form className="nf-busca" action="/produtos/" method="get" role="search">
          <label className="sr-only" htmlFor="nf-busca">
            Buscar produtos
          </label>
          <input id="nf-busca" name="busca" type="search" placeholder="Ex.: chocolate, Fofura, sorvete" />
          <button type="submit" className="nf-btn ouro">
            Buscar
          </button>
        </form>
        <ul className="nf-cats" aria-label="Categorias">
          {CATEGORIAS.map((c) => (
            <li key={c}>
              <Link href={urlCategoria(slugify(c))}>{c}</Link>
            </li>
          ))}
        </ul>
        <div className="nf-acoes">
          <Link href="/" className="nf-btn">
            Ir para o início
          </Link>
          {zap && (
            <a href={linkWhatsapp(zap, "Olá! Não encontrei uma página no site da Doce Mix.")} className="nf-btn" target="_blank" rel="noopener">
              Falar no WhatsApp
            </a>
          )}
        </div>
      </section>
    </MolduraPagina>
  );
}
