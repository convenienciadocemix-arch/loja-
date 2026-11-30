"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { Vitrine } from "@/lib/loja-dados";
import { INSTITUCIONAL } from "@/lib/redes";
import { linkWhatsapp } from "@/lib/marca";
import { useMarca } from "./MarcaContexto";
import { MolduraPagina } from "./MolduraPagina";

/** Moldura das páginas institucionais: título, menu lateral com as outras páginas e o texto. */
export function PaginaInstitucional({ kicker, titulo, resumo, atualizado, inicial, children }: { kicker: string; titulo: string; resumo: string; atualizado?: string; inicial?: Vitrine; children: ReactNode }) {
  const atual = usePathname();
  const marca = useMarca();
  return (
    <MolduraPagina inicial={inicial}>
      <nav className="pi-trilha" aria-label="Você está em">
        <Link href="/">Início</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{titulo}</span>
      </nav>

      <header className="pi-topo">
        <span className="pi-kicker">{kicker}</span>
        <h1>{titulo}</h1>
        <p>{resumo}</p>
        {atualizado && <small>Atualizado em {atualizado}</small>}
      </header>

      <div className="pi-grade">
        <aside className="pi-lateral">
          <nav aria-label="Páginas institucionais">
            <h2>Institucional</h2>
            <ul>
              {INSTITUCIONAL.map((p) => (
                <li key={p.href}>
                  <Link href={p.href} aria-current={atual === p.href ? "page" : undefined}>
                    {p.nome}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {marca.contato.whatsapp && (
            <div className="pi-ajuda">
              <b>Ficou alguma dúvida?</b>
              <p>A equipe da loja responde pelo WhatsApp{marca.contato.horario ? `, ${marca.contato.horario}` : ""}.</p>
              <a href={linkWhatsapp(marca.contato.whatsapp, `Olá! Tenho uma dúvida sobre a loja ${marca.nome}.`)} target="_blank" rel="noopener">
                Chamar no WhatsApp
              </a>
            </div>
          )}
        </aside>

        <article className="pi-texto">{children}</article>
      </div>
    </MolduraPagina>
  );
}
