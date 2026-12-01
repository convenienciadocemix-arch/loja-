"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import type { Vitrine } from "@/lib/loja-dados";
import { buscarLoja } from "@/lib/loja-viva";
import { linkTelefone, linkWhatsapp, redesDaMarca, textoLegal } from "@/lib/marca";
import { INSTITUCIONAL } from "@/lib/redes";
import { linkMapa } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { MarcasCarrossel } from "./MarcasCarrossel";
import { useMarca } from "./MarcaContexto";
import { urlCategoria } from "@/lib/urls";

function Icone({ d }: { d: string | string[] }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {(Array.isArray(d) ? d : [d]).map((x) => (
        <path key={x} d={x} />
      ))}
    </svg>
  );
}
const I = {
  envelope: "M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM22 8l-10 6L2 8",
  telefone: "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z",
  zap: "M4 20l1.3-3.9A8 8 0 1 1 8 19zM9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1a4 4 0 0 1-2-2l1-1-1-2z",
  relogio: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2",
  copiar: "M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1zM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1",
  ok: "M5 12.5l4.5 4.5L19 7.5",
  cadeado: "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6zM9.5 11.5V10a2.5 2.5 0 0 1 5 0v1.5M8.8 11.5h6.4v4.2H8.8z",
};

/** Cadastro de e-mail com o cupom de 10% de boas-vindas. */
function Newsletter() {
  const { rodape } = useMarca();
  const [email, setEmail] = useState("");
  const [site, setSite] = useState("");
  const [estado, setEstado] = useState<"livre" | "enviando" | "ok" | "erro">("livre");
  const [msg, setMsg] = useState("");
  const [cupom, setCupom] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setEstado("enviando");
    try {
      const r = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, site }) });
      const d = (await r.json().catch(() => ({}))) as { erro?: string; cupom?: string | null; jaInscrito?: boolean };
      if (!r.ok) throw new Error(d.erro || "Não foi possível cadastrar agora.");
      setCupom(d.cupom ?? null);
      setMsg(d.jaInscrito ? "Seu e-mail já estava cadastrado." : "Cadastro feito! Você vai receber as novidades da loja.");
      setEstado("ok");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Não foi possível cadastrar agora.");
      setEstado("erro");
    }
  }

  return (
    <section className="lr-news" aria-labelledby="lr-news-t">
      <div className="max-w-site lr-news-in">
        <div className="lr-news-txt">
          <span className="lr-news-icone">
            <Icone d={I.envelope} />
          </span>
          <div>
            <h2 id="lr-news-t">
              {rodape.newsletterTitulo} {rodape.newsletterDestaque && <em>{rodape.newsletterDestaque}</em>}
            </h2>
            {rodape.newsletterTexto && <p>{rodape.newsletterTexto}</p>}
          </div>
        </div>

        {estado === "ok" ? (
          <div className="lr-news-ok" role="status">
            <p>
              <Icone d={I.ok} />
              {msg}
            </p>
            {cupom && (
              <button
                type="button"
                className="lr-cupom"
                onClick={() => {
                  navigator.clipboard?.writeText(cupom).then(() => setCopiado(true), () => {});
                }}
              >
                <span>Seu cupom</span>
                <b>{cupom}</b>
                <Icone d={copiado ? I.ok : I.copiar} />
                <small>{copiado ? "Copiado!" : "Use no carrinho com este e-mail"}</small>
              </button>
            )}
          </div>
        ) : (
          <form className="lr-news-form" onSubmit={enviar} noValidate>
            <label className="sr-only" htmlFor="lr-email">
              Seu e-mail
            </label>
            <input
              id="lr-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              placeholder="Digite seu e-mail"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (estado === "erro") setEstado("livre");
              }}
              aria-invalid={estado === "erro"}
              aria-describedby={estado === "erro" ? "lr-news-erro" : undefined}
            />
            <input className="lr-mel" tabIndex={-1} autoComplete="off" aria-hidden="true" value={site} onChange={(e) => setSite(e.target.value)} />
            <button type="submit" disabled={estado === "enviando" || !email.trim()}>
              {estado === "enviando" ? "Enviando…" : "Cadastrar"}
            </button>
            {estado === "erro" && (
              <p id="lr-news-erro" className="lr-news-erro" role="alert">
                {msg}
              </p>
            )}
          </form>
        )}
      </div>
    </section>
  );
}

/**
 * Rodapé da loja: cadastro com cupom, atendimento, categorias, páginas institucionais e redes sociais.
 * Recebe a vitrine de quem já a carregou; sem ela (página inicial), busca as categorias sozinho.
 */
export function Rodape({ v }: { v?: Vitrine | null }) {
  const [propria, setPropria] = useState<Vitrine | null>(null);
  useEffect(() => {
    if (v !== undefined) return;
    buscarLoja().then((d) => d && setPropria(d));
  }, [v]);
  const dados = v === undefined ? propria : v;
  const categorias = dados ? dados.categorias.filter((c) => dados.produtos.some((p) => p.categorias.includes(c.id))) : [];
  const marca = useMarca();
  const c = marca.contato;
  const rota = (usePathname() ?? "/").replace(/\/?$/, "/");
  const redes = redesDaMarca(marca);
  const zaps = [c.whatsapp, c.whatsapp2].filter(Boolean);

  return (
    <>
    {/* Chamada para comprar (todas as páginas, menos carrinho e conta) */}
    {!/^\/(carrinho|conta|admin)\//.test(rota) && (
      <section className="cta-compra max-w-site" aria-label="Comprar na Doce Mix">
        <div className="cta-compra-txt">
          <small>Bateu vontade?</small>
          <b>Escolha agora, pague com Pix e retire grátis na loja</b>
        </div>
        <div className="cta-compra-acoes">
          <Link href="/produtos/" className="cta-compra-pri">
            Comprar agora
          </Link>
          {c.whatsapp && (
            <a href={linkWhatsapp(c.whatsapp, "Olá! Quero fazer um pedido na Doce Mix.")} target="_blank" rel="noopener" className="cta-compra-zap">
              Pedir pelo WhatsApp
            </a>
          )}
        </div>
      </section>
    )}
    {/* Computador: pedido rápido pelo WhatsApp (no celular há a aba Atendimento) */}
    {c.whatsapp && (
      <a className="zap-flutua" href={linkWhatsapp(c.whatsapp, "Olá! Quero fazer um pedido na Doce Mix.")} target="_blank" rel="noopener" aria-label="Fazer pedido pelo WhatsApp">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 20l1.2-3.7A8.2 8.2 0 1 1 8 19z" />
          <path d="M9.2 9.3c0 3 2.5 5.5 5.5 5.5l1-1.4-2-1-.9.9a4 4 0 0 1-2.1-2.1l.9-.9-1-2z" />
        </svg>
        <span>Fazer pedido</span>
      </a>
    )}
    <MarcasCarrossel />
    <footer className="lr">
      {marca.rodape.newsletter && <Newsletter />}

      <div className="max-w-site lr-colunas">
        <div className="lr-col lr-atend">
          <h2>Atendimento</h2>
          <dl>
            {c.telefone && (
              <div>
                <dt>
                  <Icone d={I.telefone} />
                  Telefone
                </dt>
                <dd>
                  <a href={linkTelefone(c.telefone)}>{c.telefone}</a>
                  {c.local && <span className="lr-tag">{c.local}</span>}
                </dd>
              </div>
            )}
            {zaps.length > 0 && (
              <div>
                <dt>
                  <Icone d={I.zap} />
                  WhatsApp
                </dt>
                {zaps.map((n, i) => (
                  <dd key={n}>
                    <a href={linkWhatsapp(n)} target="_blank" rel="noopener">
                      {n}
                    </a>
                    {zaps.length > 1 && <span className="lr-tag">Linha {i + 1}</span>}
                  </dd>
                ))}
              </div>
            )}
            {c.email && (
              <div>
                <dt>
                  <Icone d={I.envelope} />
                  E-mail
                </dt>
                <dd>
                  <a href={`mailto:${c.email}`}>{c.email}</a>
                </dd>
              </div>
            )}
            {c.horario && (
              <div className="lr-horario">
                <dt>
                  <Icone d={I.relogio} />
                  Horário de atendimento
                </dt>
                <dd>{c.horario}</dd>
              </div>
            )}
            {c.endereco && (
              <div>
                <dt>Endereço</dt>
                <dd>
                  <address style={{ fontStyle: "normal" }}>{c.endereco}</address>
                  <a href={linkMapa(c.endereco)} target="_blank" rel="noopener" className="lr-tag">
                    Como chegar
                  </a>
                </dd>
              </div>
            )}
          </dl>
          {!c.telefone && !zaps.length && !c.email && (
            <p>
              <Link href="/fale-conosco/">Fale conosco</Link>
            </p>
          )}
        </div>

        <nav className="lr-col" aria-labelledby="lr-cat-t">
          <h2 id="lr-cat-t">Categorias</h2>
          <ul>
            {categorias.map((c) => (
              <li key={c.id}>
                <Link href={urlCategoria(c.slug || c.id)}>{c.nome}</Link>
              </li>
            ))}
            <li>
              <Link href="/produtos/" className="lr-todos">
                Ver todos os produtos
              </Link>
            </li>
          </ul>
        </nav>

        <nav className="lr-col" aria-labelledby="lr-inst-t">
          <h2 id="lr-inst-t">Institucional</h2>
          <ul>
            {INSTITUCIONAL.map((p) => (
              <li key={p.href}>
                <Link href={p.href}>{p.nome}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="lr-col">
          {redes.length > 0 && (
            <>
              <h2>Redes sociais</h2>
              <ul className="lr-redes">
                {redes.map((r) => (
                  <li key={r.nome}>
                    <a href={r.href} target="_blank" rel="noopener" aria-label={r.nome} title={r.nome} data-rede={r.nome.toLowerCase()}>
                      <Icone d={[...r.d]} />
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
          {marca.rodape.pagamentos.length > 0 && (
            <>
              <h2 className={redes.length ? "lr-sub" : undefined}>Pagamento</h2>
              <ul className="lr-selos">
                {marca.rodape.pagamentos.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </>
          )}
          {marca.rodape.seguranca && (
            <>
              <h2 className="lr-sub">Segurança</h2>
              <ul className="lr-selos-seg">
                <li>
                  <a href={`https://transparencyreport.google.com/safe-browsing/search?url=${encodeURIComponent(new URL(SITE.url).host)}&hl=pt-BR`} target="_blank" rel="noopener" title="Ver a verificação do Google Safe Browsing">
                    <svg viewBox="0 0 48 48" aria-hidden="true" className="lr-g">
                      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.7 17.8 9.5 24 9.5z" />
                      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 2.9-2.2 5.4-4.7 7.1l7.6 5.9c4.4-4.1 6.9-10.1 6.9-17.5z" />
                      <path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z" />
                      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.2 0-11.5-4.2-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
                    </svg>
                    <span>
                      <small>Google</small>
                      <b>Site seguro</b>
                    </span>
                  </a>
                </li>
                <li>
                  <span className="lr-selo-ssl">
                    <Icone d={I.cadeado} />
                    <span>
                      <small>Compra segura</small>
                      <b>Conexão SSL</b>
                    </span>
                  </span>
                </li>
              </ul>
            </>
          )}
        </div>
      </div>

      <div className="lr-legal">
        <div className="max-w-site lr-legal-in">
          <div className="lr-legal-marca">
            {marca.logoRodape && <img src={marca.logoRodape} alt={marca.nome} loading="lazy" />}
            <p>
              {textoLegal(marca)}
              {c.documento && <> · {c.documento}</>}
            </p>
          </div>
          {marca.rodape.creditoTexto && (
            <p>
              Desenvolvido por{" "}
              {marca.rodape.creditoLink ? (
                <a href={marca.rodape.creditoLink} target="_blank" rel="noopener">
                  {marca.rodape.creditoTexto}
                </a>
              ) : (
                marca.rodape.creditoTexto
              )}
            </p>
          )}
        </div>
      </div>
    </footer>
    </>
  );
}
