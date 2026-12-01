"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Categoria } from "@/lib/loja-tipos";
import { linkTelefone, linkWhatsapp } from "@/lib/marca";
import { urlCategoria } from "@/lib/urls";
import { useMarca } from "./MarcaContexto";

const D = {
  produtos: "M5 8h14l-1 12H6zM9 8V6.5a3 3 0 0 1 6 0V8",
  inicio: "M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1h-5v-6h-5v6h-5a1 1 0 0 1-1-1z",
  categorias: "M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z",
  atendimento: "M4 13v-1a8 8 0 0 1 16 0v1M4 13a2 2 0 0 1 2-2h1v6H6a2 2 0 0 1-2-2zM20 13a2 2 0 0 0-2-2h-1v6h1a2 2 0 0 0 2-2zM18 17v.5a3.5 3.5 0 0 1-3.5 3.5H12",
  carrinho: "M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.4a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2M9.5 20.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM17.5 20.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  usuario: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5",
  fechar: "M6 6l12 12M18 6 6 18",
  seta: "m9 6 6 6-6 6",
};

function Ic({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

type Painel = "categorias" | "atendimento" | null;

type Props = {
  categorias: (Categoria & { qtd: number; foto?: string })[];
  clienteNome: string | null;
  temOferta: boolean;
  temMaisVendidos: boolean;
};

/** Navegação inferior estilo aplicativo, só no celular: Início, Categorias, Atendimento, Carrinho e Conta. */
export function BarraApp({ categorias, clienteNome, temOferta, temMaisVendidos }: Props) {
  // Sempre com barra final (o site exportado usa /pagina/), para comparar com os links
  const rota = (usePathname() ?? "/").replace(/\/?$/, "/");
  const [painel, setPainel] = useState<Painel>(null);
  const marca = useMarca();
  const c = marca.contato;

  useEffect(() => setPainel(null), [rota]);

  useEffect(() => {
    if (!painel) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setPainel(null);
    document.documentElement.classList.add("ba-travado");
    addEventListener("keydown", esc);
    return () => {
      document.documentElement.classList.remove("ba-travado");
      removeEventListener("keydown", esc);
    };
  }, [painel]);

  const ativa =
    painel ??
    (rota === "/"
      ? "inicio"
      : rota.startsWith("/categoria")
        ? "categorias"
        : rota.startsWith("/produto") || rota === "/ofertas/" || rota === "/mais-vendidos/"
          ? "produtos"
        : rota.startsWith("/conta/") || rota.startsWith("/rastrear/")
            ? "conta"
            : rota === "/fale-conosco/"
              ? "atendimento"
              : "");

  const zap = (numero: string) => linkWhatsapp(numero, `Olá! Preciso de atendimento sobre a loja ${marca.nome}.`);
  const alternar = (p: Exclude<Painel, null>) => setPainel((atual) => (atual === p ? null : p));

  return (
    <>
      <nav className="ba" aria-label="Navegação do aplicativo">
        <Link href="/" className={ativa === "inicio" ? "ativo" : undefined} aria-current={rota === "/" ? "page" : undefined} onClick={() => setPainel(null)}>
          <span className="ba-ic"><Ic d={D.inicio} /></span>
          Início
        </Link>
        <Link href="/produtos/" className={ativa === "produtos" ? "ativo" : undefined} onClick={() => setPainel(null)}>
          <span className="ba-ic"><Ic d={D.produtos} /></span>
          Produtos
        </Link>
        <button type="button" className={ativa === "categorias" ? "ativo" : undefined} aria-expanded={painel === "categorias"} aria-controls="ba-categorias" onClick={() => alternar("categorias")}>
          <span className="ba-ic"><Ic d={D.categorias} /></span>
          Categorias
        </button>
        <button type="button" className={ativa === "atendimento" ? "ativo" : undefined} aria-expanded={painel === "atendimento"} aria-controls="ba-atendimento" onClick={() => alternar("atendimento")}>
          <span className="ba-ic"><Ic d={D.atendimento} /></span>
          Atendimento
        </button>
        <Link href="/carrinho/" className={rota === "/carrinho/" ? "ativo" : undefined} onClick={() => setPainel(null)}>
          <span className="ba-ic"><Ic d={D.carrinho} /></span>
          Carrinho
        </Link>
      </nav>

      {painel && <button type="button" className="ba-veu" aria-label="Fechar" onClick={() => setPainel(null)} />}

      <section id="ba-categorias" className={`ba-folha${painel === "categorias" ? " aberta" : ""}`} aria-label="Categorias" aria-hidden={painel !== "categorias"} inert={painel !== "categorias"}>
        <div className="ba-folha-topo">
          <span className="ba-alca" aria-hidden="true" />
          <h2>Categorias</h2>
          <button type="button" className="ba-fechar" aria-label="Fechar categorias" onClick={() => setPainel(null)}><Ic d={D.fechar} /></button>
        </div>
        <ul className="ba-cats">
          {categorias.map((c) => (
            <li key={c.id}>
              <Link href={urlCategoria(c.slug || c.id)}>
                <span className="ba-cat-foto">{c.foto ? <img src={c.foto} alt="" loading="lazy" /> : null}</span>
                <b>{c.nome}</b>
                <small>{c.qtd} {c.qtd === 1 ? "produto" : "produtos"}</small>
              </Link>
            </li>
          ))}
        </ul>
        <ul className="ba-lista">
          <li><Link href="/produtos/">Todos os produtos<Ic d={D.seta} /></Link></li>
          {temOferta && <li><Link href="/ofertas/">Ofertas<Ic d={D.seta} /></Link></li>}
          {temMaisVendidos && <li><Link href="/mais-vendidos/">Mais vendidos<Ic d={D.seta} /></Link></li>}
          <li><Link href="/rastrear/">Rastrear pedido<Ic d={D.seta} /></Link></li>
        </ul>
      </section>

      <section id="ba-atendimento" className={`ba-folha${painel === "atendimento" ? " aberta" : ""}`} aria-label="Atendimento" aria-hidden={painel !== "atendimento"} inert={painel !== "atendimento"}>
        <div className="ba-folha-topo">
          <span className="ba-alca" aria-hidden="true" />
          <h2>Atendimento</h2>
          <button type="button" className="ba-fechar" aria-label="Fechar atendimento" onClick={() => setPainel(null)}><Ic d={D.fechar} /></button>
        </div>
        {c.horario && <p className="ba-hor">{c.horario}</p>}
        <ul className="ba-lista">
          {[c.whatsapp, c.whatsapp2].filter(Boolean).map((n, i, l) => (
            <li key={n}><a href={zap(n)} target="_blank" rel="noopener"><span>{l.length > 1 ? `WhatsApp ${i + 1}` : "WhatsApp"}<small>{n}</small></span><Ic d={D.seta} /></a></li>
          ))}
          {c.telefone && <li><a href={linkTelefone(c.telefone)}><span>Telefone<small>{c.telefone}</small></span><Ic d={D.seta} /></a></li>}
          {c.email && <li><a href={`mailto:${c.email}`}><span>E-mail<small>{c.email}</small></span><Ic d={D.seta} /></a></li>}
          <li><Link href="/fale-conosco/"><span>Fale conosco<small>Mande sua mensagem pelo formulário</small></span><Ic d={D.seta} /></Link></li>
          <li><Link href="/como-comprar/"><span>Como comprar<small>Passo a passo, pagamento e entrega</small></span><Ic d={D.seta} /></Link></li>
        </ul>
      </section>
    </>
  );
}
