"use client";

import { useState, type CSSProperties } from "react";
import { CATALOGO_GATEWAYS, type GatewayCfg, type GatewayId, gatewayPadrao } from "@/lib/gateways-pagamento";
import type { ConfigLoja } from "@/lib/loja-tipos";
import type { PropsSecao } from "./PainelLoja";
import { Area, Caixa, Campo, Escolha, Liga, Numero, Texto } from "./ui";

/** Página própria do painel: gateways e formas manuais de pagamento. */
export function FormasPagamento({ dados, agir }: PropsSecao) {
  const [p, setP] = useState(dados.config.pagamentos);
  const [salvando, setSalvando] = useState(false);
  const mudou = JSON.stringify(p) !== JSON.stringify(dados.config.pagamentos);

  const m = (patch: Partial<ConfigLoja["pagamentos"]>) => setP((x) => ({ ...x, ...patch }));

  const gateways = { ...Object.fromEntries(CATALOGO_GATEWAYS.map((g) => [g.id, gatewayPadrao(g.id)])), ...(p.gateways ?? {}) } as Record<GatewayId, GatewayCfg>;

  const mudaGw = (id: GatewayId, patch: Partial<GatewayCfg>) => {
    m({ gateways: { ...gateways, [id]: { ...gateways[id], ...patch } } });
  };

  const salvar = async () => {
    setSalvando(true);
    await agir({ acao: "salvar-config", config: { ...dados.config, pagamentos: p } }, "Formas de pagamento salvas.");
    setSalvando(false);
  };

  return (
    <>
      <div className="la-titulo">
        <h1>Formas de pagamento</h1>
      </div>
      <p className="la-ajuda">
        Ative as formas que o cliente verá na finalização. Para cartão de crédito e débito, integre um gateway abaixo com as chaves da sua conta — o pagamento acontece no ambiente seguro do provedor (a loja não guarda dados de cartão).
      </p>

      <h3 className="la-sub-titulo" style={{ margin: "4px 0 10px", fontWeight: 900, color: "var(--la-navy)" }}>
        Gateways · cartão de crédito e débito
      </h3>
      <p className="la-ajuda" style={{ marginTop: -4 }}>
        Escolha Mercado Pago, PagBank, PicPay e outros. Ligue/desligue cada um e cole as credenciais do painel do provedor. Quem estiver ativo e com chave ou link aparece na loja.
      </p>
      <div className="la-gateways">
        {CATALOGO_GATEWAYS.map((cat) => {
          const g = gateways[cat.id];
          const ok = g.ativo && !!(g.accessToken.trim() || g.checkoutUrl.trim());
          return (
            <Caixa
              key={cat.id}
              className={`la-caixa-config la-gateway${g.ativo ? " ativo" : ""}`}
              titulo={
                <span className="la-gateway-cab">
                  <span>
                    <b>{cat.nome}</b>
                    <small>{cat.resumo}</small>
                  </span>
                  <span className={`la-selo${ok ? "" : " aviso"}`} style={{ "--selo": ok ? "#1d7a3a" : g.ativo ? "#b45309" : "#64748b" } as CSSProperties}>
                    {ok ? "Pronto na loja" : g.ativo ? "Falta chave ou link" : "Desligado"}
                  </span>
                </span>
              }
            >
              <Liga valor={g.ativo} mudar={(v) => mudaGw(cat.id, { ativo: v })} rotulo={`Ativar ${cat.nome}`} ajuda="Quando ativo e configurado, o cliente pode pagar com cartão por este meio." />
              <div className="la-grade">
                <Campo rotulo="Título na loja">
                  <Texto valor={g.titulo} mudar={(v) => mudaGw(cat.id, { titulo: v })} />
                </Campo>
                <Campo rotulo="Ambiente">
                  <Escolha
                    valor={g.modo}
                    mudar={(v) => mudaGw(cat.id, { modo: v as GatewayCfg["modo"] })}
                    opcoes={[
                      ["producao", "Produção (cobrança real)"],
                      ["teste", "Teste / sandbox"],
                    ]}
                  />
                </Campo>
                <div className="la-campo largo">
                  <span className="la-rotulo">Aceitar no checkout</span>
                  <div className="la-linha" style={{ gap: 16 }}>
                    <Liga valor={g.credito} mudar={(v) => mudaGw(cat.id, { credito: v })} rotulo="Cartão de crédito" />
                    <Liga valor={g.debito} mudar={(v) => mudaGw(cat.id, { debito: v })} rotulo="Cartão de débito" />
                  </div>
                </div>
                {cat.campos.includes("publicKey") && (
                  <Campo rotulo="Chave pública / Public Key / Client ID" ajuda="Visível no painel do provedor. Não é a senha da conta.">
                    <Texto valor={g.publicKey} mudar={(v) => mudaGw(cat.id, { publicKey: v })} placeholder="APP_USR-… ou pk_…" autoComplete="off" />
                  </Campo>
                )}
                {cat.campos.includes("accessToken") && (
                  <Campo rotulo="Access Token / API Key / Secret" ajuda="Fica só no servidor. Nunca compartilhe em público.">
                    <Texto valor={g.accessToken} mudar={(v) => mudaGw(cat.id, { accessToken: v })} type="password" placeholder="••••••••" autoComplete="new-password" />
                  </Campo>
                )}
                {cat.campos.includes("email") && (
                  <Campo rotulo="E-mail da conta">
                    <Texto valor={g.email} mudar={(v) => mudaGw(cat.id, { email: v })} type="email" />
                  </Campo>
                )}
                {cat.campos.includes("checkoutUrl") && (
                  <Campo rotulo="Link de checkout / pagamento" ajuda="Use se o provedor fornecer um link fixo ou de cobrança.">
                    <Texto valor={g.checkoutUrl} mudar={(v) => mudaGw(cat.id, { checkoutUrl: v })} type="url" placeholder="https://" />
                  </Campo>
                )}
                <Campo rotulo="Instruções para o cliente" largo>
                  <Area valor={g.instrucoes} mudar={(v) => mudaGw(cat.id, { instrucoes: v })} linhas={2} />
                </Campo>
              </div>
              <p className="la-ajuda">
                Conta e documentação:{" "}
                <a href={cat.site} target="_blank" rel="noopener">
                  {cat.site.replace(/^https?:\/\//, "")}
                </a>
                {" · "}
                <a href={cat.docs} target="_blank" rel="noopener">
                  docs
                </a>
              </p>
            </Caixa>
          );
        })}
      </div>

      <h3 className="la-sub-titulo" style={{ margin: "18px 0 10px", fontWeight: 900, color: "var(--la-navy)" }}>
        Formas manuais e locais
      </h3>
      <Caixa titulo="Pix" className="la-caixa-config">
        <Liga valor={p.pix.ativo} mudar={(v) => m({ pix: { ...p.pix, ativo: v } })} rotulo="Aceitar Pix" />
        <div className="la-grade">
          <Campo rotulo="Título">
            <Texto valor={p.pix.titulo} mudar={(v) => m({ pix: { ...p.pix, titulo: v } })} />
          </Campo>
          <Campo rotulo="Chave Pix" ajuda="CPF/CNPJ, e-mail, telefone (+55…) ou chave aleatória.">
            <Texto valor={p.pix.chave} mudar={(v) => m({ pix: { ...p.pix, chave: v } })} />
          </Campo>
          <Campo rotulo="Nome de quem recebe" ajuda="Até 25 letras, sem acento.">
            <Texto valor={p.pix.recebedor} mudar={(v) => m({ pix: { ...p.pix, recebedor: v } })} />
          </Campo>
          <Campo rotulo="Cidade de quem recebe">
            <Texto valor={p.pix.cidade} mudar={(v) => m({ pix: { ...p.pix, cidade: v } })} />
          </Campo>
          <Campo rotulo="Desconto no Pix (%)" ajuda="0 = sem desconto.">
            <Numero valor={p.pix.descontoPercentual} mudar={(v) => m({ pix: { ...p.pix, descontoPercentual: Math.min(50, Math.max(0, v ?? 0)) } })} min={0} max={50} />
          </Campo>
          <Campo rotulo="Instruções" largo>
            <Area valor={p.pix.instrucoes} mudar={(v) => m({ pix: { ...p.pix, instrucoes: v } })} linhas={2} />
          </Campo>
        </div>
        {p.pix.ativo && !p.pix.chave && <p className="la-erro">Sem chave, o Pix não aparece na loja.</p>}
      </Caixa>
      <Caixa titulo="Combinar pelo WhatsApp" className="la-caixa-config">
        <Liga valor={p.whatsapp.ativo} mudar={(v) => m({ whatsapp: { ...p.whatsapp, ativo: v } })} rotulo="Ativo" ajuda="O pedido fica registrado e a equipe combina o pagamento pelo WhatsApp." />
        <div className="la-grade">
          <Campo rotulo="Título">
            <Texto valor={p.whatsapp.titulo} mudar={(v) => m({ whatsapp: { ...p.whatsapp, titulo: v } })} />
          </Campo>
          <Campo rotulo="Instruções" largo>
            <Area valor={p.whatsapp.instrucoes} mudar={(v) => m({ whatsapp: { ...p.whatsapp, instrucoes: v } })} linhas={2} />
          </Campo>
        </div>
      </Caixa>
      <Caixa titulo="Link genérico de cartão" className="la-caixa-config">
        <Liga valor={p.linkCartao.ativo} mudar={(v) => m({ linkCartao: { ...p.linkCartao, ativo: v } })} rotulo="Ativo" ajuda="Fallback: um único link de pagamento (maquininha, InfinitePay, etc.) se você não usar os gateways acima." />
        <div className="la-grade">
          <Campo rotulo="Título">
            <Texto valor={p.linkCartao.titulo} mudar={(v) => m({ linkCartao: { ...p.linkCartao, titulo: v } })} />
          </Campo>
          <Campo rotulo="Link de pagamento">
            <Texto valor={p.linkCartao.link} mudar={(v) => m({ linkCartao: { ...p.linkCartao, link: v } })} type="url" placeholder="https://" />
          </Campo>
          <Campo rotulo="Instruções" largo>
            <Area valor={p.linkCartao.instrucoes} mudar={(v) => m({ linkCartao: { ...p.linkCartao, instrucoes: v } })} linhas={2} />
          </Campo>
        </div>
      </Caixa>
      <Caixa titulo="Transferência bancária" className="la-caixa-config">
        <Liga valor={p.transferencia.ativo} mudar={(v) => m({ transferencia: { ...p.transferencia, ativo: v } })} rotulo="Ativo" />
        <div className="la-grade">
          <Campo rotulo="Título">
            <Texto valor={p.transferencia.titulo} mudar={(v) => m({ transferencia: { ...p.transferencia, titulo: v } })} />
          </Campo>
          <Campo rotulo="Dados da conta" largo>
            <Area valor={p.transferencia.dados} mudar={(v) => m({ transferencia: { ...p.transferencia, dados: v } })} linhas={3} placeholder="Banco, agência, conta, titular, CNPJ" />
          </Campo>
          <Campo rotulo="Instruções" largo>
            <Area valor={p.transferencia.instrucoes} mudar={(v) => m({ transferencia: { ...p.transferencia, instrucoes: v } })} linhas={2} />
          </Campo>
        </div>
      </Caixa>
      <Caixa titulo="Pagar na retirada" className="la-caixa-config">
        <Liga valor={p.naEntrega.ativo} mudar={(v) => m({ naEntrega: { ...p.naEntrega, ativo: v } })} rotulo="Ativo" />
        <Liga valor={p.naEntrega.soRetirada} mudar={(v) => m({ naEntrega: { ...p.naEntrega, soRetirada: v } })} rotulo="Só para quem escolhe retirar na loja" />
        <div className="la-grade">
          <Campo rotulo="Título">
            <Texto valor={p.naEntrega.titulo} mudar={(v) => m({ naEntrega: { ...p.naEntrega, titulo: v } })} />
          </Campo>
          <Campo rotulo="Instruções" largo>
            <Area valor={p.naEntrega.instrucoes} mudar={(v) => m({ naEntrega: { ...p.naEntrega, instrucoes: v } })} linhas={2} />
          </Campo>
        </div>
      </Caixa>

      <div className={`la-salvar-fixo${mudou ? " mudou" : ""}`}>
        <span>{mudou ? "Há alterações não salvas." : "Tudo salvo."}</span>
        {mudou && (
          <button type="button" className="la-btn" onClick={() => setP(dados.config.pagamentos)}>
            Desfazer
          </button>
        )}
        <button type="button" className="la-btn la-btn-pri" onClick={salvar} disabled={!mudou || salvando}>
          {salvando ? "Salvando…" : "Salvar alterações"}
        </button>
      </div>
    </>
  );
}
