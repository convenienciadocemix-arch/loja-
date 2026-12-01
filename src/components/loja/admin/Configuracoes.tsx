"use client";

import { useState, type CSSProperties } from "react";
import { CATALOGO_GATEWAYS, type GatewayCfg, type GatewayId, gatewayPadrao } from "@/lib/gateways-pagamento";
import { type ConfigLoja, type MetodoFrete, STATUS_PEDIDO, type StatusPedido, UFS, type ZonaFrete } from "@/lib/loja-tipos";
import type { PropsSecao } from "./PainelLoja";
import { Area, Caixa, Campo, Dinheiro, Escolha, Etiquetas, Liga, Marcar, Numero, Texto } from "./ui";

const ABAS = [
  ["geral", "Geral"],
  ["produtos", "Produtos"],
  ["impostos", "Impostos"],
  ["entrega", "Entrega"],
  ["pagamentos", "Formas de pagamento"],
  ["contas", "Contas e privacidade"],
  ["emails", "E-mails"],
  ["avancado", "Avançado"],
] as const;
type Aba = (typeof ABAS)[number][0];

const novoId = () => Math.random().toString(36).slice(2, 10);

export function Configuracoes({ dados, agir, rota, ir }: PropsSecao) {
  const aba = (ABAS.some(([a]) => a === rota[1]) ? rota[1] : "geral") as Aba;
  const [c, setC] = useState<ConfigLoja>(dados.config);
  const [salvando, setSalvando] = useState(false);
  const mudou = JSON.stringify(c) !== JSON.stringify(dados.config);

  function parte<K extends keyof ConfigLoja>(k: K) {
    return [c[k], (m: Partial<ConfigLoja[K]>) => setC((x) => ({ ...x, [k]: { ...x[k], ...m } }))] as const;
  }

  const salvar = async () => {
    setSalvando(true);
    await agir({ acao: "salvar-config", config: { ...c, marca: { ...c.marca, nome: c.geral.nome || c.marca.nome } } }, "Configurações salvas.");
    setSalvando(false);
  };

  return (
    <>
      <div className="la-titulo">
        <h1>Configurações</h1>
      </div>
      <nav className="la-abas-config" aria-label="Partes das configurações">
        {ABAS.map(([id, nome]) => (
          <button key={id} type="button" aria-current={aba === id ? "page" : undefined} onClick={() => ir(`config/${id}`)}>
            {nome}
          </button>
        ))}
      </nav>

      <div className="la-config">
        {aba === "geral" && <Geral parte={parte("geral")} />}
        {aba === "produtos" && <Produtos parte={parte("produtos")} />}
        {aba === "impostos" && <Impostos parte={parte("impostos")} />}
        {aba === "entrega" && <Entrega parte={parte("frete")} />}
        {aba === "pagamentos" && <Pagamentos parte={parte("pagamentos")} />}
        {aba === "contas" && <Contas parte={parte("contas")} />}
        {aba === "emails" && <Emails parte={parte("emails")} />}
        {aba === "avancado" && <Avancado parte={parte("avancado")} />}
      </div>

      <div className={`la-salvar-fixo${mudou ? " mudou" : ""}`}>
        <span>{mudou ? "Há alterações não salvas." : "Tudo salvo."}</span>
        {mudou && (
          <button type="button" className="la-btn" onClick={() => setC(dados.config)}>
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

type Parte<K extends keyof ConfigLoja> = { parte: readonly [ConfigLoja[K], (m: Partial<ConfigLoja[K]>) => void] };

function Geral({ parte: [g, m] }: Parte<"geral">) {
  return (
    <>
      <Caixa titulo="Endereço da loja" className="la-caixa-config">
        <p className="la-ajuda">De onde os produtos saem. Usado nos pedidos e para calcular a retirada.</p>
        <div className="la-grade">
          <Campo rotulo="Nome da loja" largo><Texto valor={g.nome} mudar={(v) => m({ nome: v })} /></Campo>
          <Campo rotulo="Endereço" largo><Texto valor={g.endereco} mudar={(v) => m({ endereco: v })} placeholder="Rua, número, bairro" /></Campo>
          <Campo rotulo="Cidade"><Texto valor={g.cidade} mudar={(v) => m({ cidade: v })} /></Campo>
          <Campo rotulo="Estado"><Escolha valor={g.uf} mudar={(v) => m({ uf: v })} opcoes={UFS.map((u) => [u, u])} /></Campo>
          <Campo rotulo="CEP"><Texto valor={g.cep} mudar={(v) => m({ cep: v })} inputMode="numeric" /></Campo>
        </div>
      </Caixa>
      <Caixa titulo="Contato" className="la-caixa-config">
        <div className="la-grade">
          <Campo rotulo="WhatsApp da loja" ajuda="Só números, com DDI e DDD. Ex.: 5511961605164"><Texto valor={g.whatsapp} mudar={(v) => m({ whatsapp: v.replace(/\D/g, "") })} inputMode="tel" /></Campo>
          <Campo rotulo="E-mail da loja"><Texto valor={g.email} mudar={(v) => m({ email: v })} type="email" /></Campo>
        </div>
      </Caixa>
      <Caixa titulo="Vendas" className="la-caixa-config">
        <Liga valor={g.lojaAberta} mudar={(v) => m({ lojaAberta: v })} rotulo="Loja aberta para compras" ajuda="Fechada, os produtos continuam aparecendo, mas não dá para finalizar a compra." />
        <Campo rotulo="Aviso no alto da loja" ajuda="Ex.: “Pedidos feitos até sexta saem na segunda”. Vazio = sem aviso." largo>
          <Texto valor={g.avisoLoja} mudar={(v) => m({ avisoLoja: v })} />
        </Campo>
        <Campo rotulo="Vender para">
          <Escolha valor={g.vendaPara} mudar={(v) => m({ vendaPara: v })} opcoes={[["todo-brasil", "Todo o Brasil"], ["estados", "Só alguns estados"]]} />
        </Campo>
        {g.vendaPara === "estados" && <Marcar valores={g.estadosVenda} mudar={(v) => m({ estadosVenda: v })} opcoes={UFS.map((u) => [u, u])} />}
        <Campo rotulo="Moeda"><Escolha valor={g.moeda} mudar={(v) => m({ moeda: v })} opcoes={[["BRL", "Real brasileiro (R$)"]]} /></Campo>
      </Caixa>
    </>
  );
}

function Produtos({ parte: [p, m] }: Parte<"produtos">) {
  return (
    <>
      <Caixa titulo="Página da loja" className="la-caixa-config">
        <Campo rotulo="Ordem dos produtos">
          <Escolha
            valor={p.paginaLojaOrdem}
            mudar={(v) => m({ paginaLojaOrdem: v })}
            opcoes={[["destaque", "Destaques primeiro"], ["recentes", "Mais recentes"], ["mais-vendidos", "Mais vendidos"], ["preco-menor", "Menor preço"], ["preco-maior", "Maior preço"], ["nome", "Nome (A–Z)"]]}
          />
        </Campo>
      </Caixa>
      <Caixa titulo="Medidas" className="la-caixa-config">
        <div className="la-grade">
          <Campo rotulo="Unidade de peso"><Escolha valor={p.unidadePeso} mudar={(v) => m({ unidadePeso: v })} opcoes={[["kg", "kg"], ["g", "g"]]} /></Campo>
          <Campo rotulo="Unidade de medida"><Escolha valor={p.unidadeMedida} mudar={(v) => m({ unidadeMedida: v })} opcoes={[["cm", "cm"], ["m", "m"]]} /></Campo>
        </div>
      </Caixa>
      <Caixa titulo="Estoque" className="la-caixa-config">
        <div className="la-grade">
          <Campo rotulo="Aviso de estoque baixo" ajuda="Avisa no painel quando chegar a esta quantidade."><Numero valor={p.estoqueBaixo} mudar={(v) => m({ estoqueBaixo: v ?? 0 })} min={0} /></Campo>
          <Campo rotulo="Esgotado a partir de"><Numero valor={p.estoqueEsgotado} mudar={(v) => m({ estoqueEsgotado: v ?? 0 })} min={0} /></Campo>
          <Campo rotulo="Mostrar quantidade na loja">
            <Escolha valor={p.mostrarEstoque} mudar={(v) => m({ mostrarEstoque: v })} opcoes={[["sempre", "Sempre (“12 em estoque”)"], ["pouco", "Só quando estiver acabando (“Últimas 2”)"], ["nunca", "Nunca"]]} />
          </Campo>
          <Campo rotulo="Reservar estoque de pedido não pago (minutos)" ajuda="Referência para a equipe cancelar pedidos sem pagamento."><Numero valor={p.reservarMinutos} mudar={(v) => m({ reservarMinutos: v ?? 0 })} min={0} /></Campo>
        </div>
        <Liga valor={p.ocultarEsgotados} mudar={(v) => m({ ocultarEsgotados: v })} rotulo="Esconder produtos esgotados da loja" />
      </Caixa>
    </>
  );
}

function Impostos({ parte: [t, m] }: Parte<"impostos">) {
  return (
    <Caixa titulo="Impostos" className="la-caixa-config">
      <Liga valor={t.precosComImposto} mudar={(v) => m({ precosComImposto: v })} rotulo="Os preços já incluem os impostos" ajuda="No Brasil, o preço ao consumidor já vem com os tributos." />
      <Campo rotulo="Aviso de impostos na finalização" ajuda="Ex.: “Valores com impostos inclusos”. Vazio = sem aviso." largo>
        <Texto valor={t.mostrarAviso} mudar={(v) => m({ mostrarAviso: v })} />
      </Campo>
    </Caixa>
  );
}

function Entrega({ parte: [f, m] }: Parte<"frete">) {
  const fr = f.frenet ?? {
    ativo: true,
    token: "",
    cepOrigem: "",
    incluirCorreios: true,
    pesoPadraoKg: 0.3,
    alturaPadraoCm: 6,
    larguraPadraoCm: 16,
    comprimentoPadraoCm: 20,
  };
  const mudarFr = (n: Partial<typeof fr>) => m({ frenet: { ...fr, ...n } });
  const mudarZona = (id: string, z: Partial<ZonaFrete>) => m({ zonas: f.zonas.map((x) => (x.id === id ? { ...x, ...z } : x)) });
  const mover = (i: number, d: -1 | 1) => {
    const z = [...f.zonas];
    const j = i + d;
    if (j < 0 || j >= z.length) return;
    [z[i], z[j]] = [z[j], z[i]];
    m({ zonas: z });
  };
  return (
    <>
      <Caixa titulo="Frenet e Correios (calculadora de frete automática)" className="la-caixa-config">
        <p className="la-ajuda">
          Ao digitar o CEP no carrinho, a loja calcula automaticamente os Correios (PAC e SEDEX) e as transportadoras cadastradas na Frenet usando o token configurado abaixo ou na variável <code>FRENET_TOKEN</code> do servidor.
        </p>
        <Liga valor={fr.ativo} mudar={(v) => mudarFr({ ativo: v })} rotulo="Ativar calculadora de frete via Frenet" />
        <Liga
          valor={fr.incluirCorreios}
          mudar={(v) => mudarFr({ incluirCorreios: v })}
          rotulo="Manter Correios (PAC e SEDEX) na cotação"
          ajuda="Ativado por padrão para exibir sempre Correios PAC e SEDEX junto às transportadoras."
        />
        <div className="la-grade">
          <Campo rotulo="Token da Frenet" ajuda="Opcional se já estiver definido em FRENET_TOKEN no servidor." largo>
            <Texto valor={fr.token} mudar={(v) => mudarFr({ token: v.trim() })} placeholder="Cole aqui o token da Frenet" />
          </Campo>
          <Campo rotulo="CEP de origem" ajuda="CEP de postagem dos produtos (só números).">
            <Texto valor={fr.cepOrigem} mudar={(v) => mudarFr({ cepOrigem: v.replace(/\D/g, "").slice(0, 8) })} inputMode="numeric" placeholder="00000000" />
          </Campo>
          <Campo rotulo="Peso padrão (kg)" ajuda="Usado quando o produto não tem peso cadastrado.">
            <Numero valor={fr.pesoPadraoKg} mudar={(v) => mudarFr({ pesoPadraoKg: v ?? 0.3 })} min={0.05} step={0.05} />
          </Campo>
          <Campo rotulo="Altura padrão (cm)">
            <Numero valor={fr.alturaPadraoCm} mudar={(v) => mudarFr({ alturaPadraoCm: v ?? 6 })} min={1} />
          </Campo>
          <Campo rotulo="Largura padrão (cm)">
            <Numero valor={fr.larguraPadraoCm} mudar={(v) => mudarFr({ larguraPadraoCm: v ?? 16 })} min={1} />
          </Campo>
          <Campo rotulo="Comprimento padrão (cm)">
            <Numero valor={fr.comprimentoPadraoCm} mudar={(v) => mudarFr({ comprimentoPadraoCm: v ?? 20 })} min={1} />
          </Campo>
        </div>
      </Caixa>
      <Caixa titulo="Zonas de entrega (Frete Grátis e Retirada)" className="la-caixa-config">
        <p className="la-ajuda">
          O cliente cai na primeira zona que combina com o CEP dele (de cima para baixo). Use estados (SP, RJ) ou faixas de CEP (11000-11999 = Baixada Santista). Uma zona sem regiões vale para o resto do Brasil: deixe-a por último.
        </p>
        {f.zonas.map((z, i) => (
          <details key={z.id} className="la-zona" open={f.zonas.length <= 3}>
            <summary>
              <b>{z.nome || "Zona sem nome"}</b>
              <span>{z.regioes.length ? z.regioes.join(", ") : "Resto do Brasil"}</span>
              <span>{z.metodos.filter((x) => x.ativo).map((x) => x.nome).join(", ") || "Sem formas de entrega"}</span>
            </summary>
            <div className="la-grade">
              <Campo rotulo="Nome da zona"><Texto valor={z.nome} mudar={(v) => mudarZona(z.id, { nome: v })} /></Campo>
              <Campo rotulo="Regiões (estados ou faixas de CEP)" largo>
                <Etiquetas valores={z.regioes} mudar={(v) => mudarZona(z.id, { regioes: v.map((x) => x.toUpperCase()) })} sugestoes={UFS} placeholder="SP, RJ ou 11000-11999" />
              </Campo>
            </div>
            <h4 className="la-sub-titulo">Formas de entrega</h4>
            {z.metodos.map((x) => (
              <Metodo key={x.id} m={x} mudar={(n) => mudarZona(z.id, { metodos: z.metodos.map((y) => (y.id === x.id ? { ...y, ...n } : y)) })} tirar={() => mudarZona(z.id, { metodos: z.metodos.filter((y) => y.id !== x.id) })} />
            ))}
            <div className="la-linha">
              <select
                className="la-input la-input-curto"
                value=""
                onChange={(e) => {
                  const tipo = e.target.value as MetodoFrete["tipo"];
                  if (!tipo) return;
                  const nomes = { fixo: "Entrega", gratis: "Frete grátis", retirada: "Retirar na loja", "por-peso": "Transportadora (por peso)" };
                  mudarZona(z.id, { metodos: [...z.metodos, { id: novoId(), tipo, nome: nomes[tipo], valor: 0, minimo: null, ativo: true }] });
                }}
                aria-label="Adicionar forma de entrega"
              >
                <option value="">Adicionar forma de entrega…</option>
                <option value="fixo">Valor fixo</option>
                <option value="por-peso">Por peso</option>
                <option value="gratis">Frete grátis</option>
                <option value="retirada">Retirada no local</option>
              </select>
              <button type="button" className="la-btn" onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Subir zona">↑</button>
              <button type="button" className="la-btn" onClick={() => mover(i, 1)} disabled={i === f.zonas.length - 1} aria-label="Descer zona">↓</button>
              <button type="button" className="la-perigo-link" onClick={() => confirm(`Excluir a zona "${z.nome}"?`) && m({ zonas: f.zonas.filter((y) => y.id !== z.id) })}>
                Excluir zona
              </button>
            </div>
          </details>
        ))}
        <button type="button" className="la-btn" onClick={() => m({ zonas: [...f.zonas, { id: novoId(), nome: "Nova zona", regioes: [], metodos: [] }] })}>
          Adicionar zona
        </button>
      </Caixa>
      <Caixa titulo="Opções de entrega" className="la-caixa-config">
        <Liga valor={f.calcularNoCarrinho} mudar={(v) => m({ calcularNoCarrinho: v })} rotulo="Calcular o frete no carrinho pelo CEP" />
        <Liga valor={f.exigirEndereco} mudar={(v) => m({ exigirEndereco: v })} rotulo="Pedir endereço completo na finalização" ajuda="Desligado, o cliente pode combinar a entrega pelo WhatsApp." />
      </Caixa>
    </>
  );
}

function Metodo({ m: x, mudar, tirar }: { m: MetodoFrete; mudar: (n: Partial<MetodoFrete>) => void; tirar: () => void }) {
  const TIPOS = { fixo: "Valor fixo", gratis: "Frete grátis", retirada: "Retirada no local", "por-peso": "Por peso" };
  return (
    <div className="la-metodo">
      <div className="la-metodo-cab">
        <b>{TIPOS[x.tipo]}</b>
        <Liga valor={x.ativo} mudar={(v) => mudar({ ativo: v })} rotulo="Ativo" />
        <button type="button" className="la-perigo-link" onClick={tirar}>Remover</button>
      </div>
      <div className="la-grade">
        <Campo rotulo="Nome que o cliente vê"><Texto valor={x.nome} mudar={(v) => mudar({ nome: v })} /></Campo>
        <Campo rotulo="Prazo"><Texto valor={x.prazo} mudar={(v) => mudar({ prazo: v })} placeholder="Ex.: 3 a 7 dias úteis" /></Campo>
        {x.tipo !== "gratis" && (
          <Campo rotulo={x.tipo === "por-peso" ? "Valor até 1 kg" : "Valor"}>
            <Dinheiro valor={x.valor} mudar={(v) => mudar({ valor: v ?? 0 })} />
          </Campo>
        )}
        {x.tipo === "por-peso" && (
          <Campo rotulo="Cada kg a mais">
            <Dinheiro valor={x.porKg} mudar={(v) => mudar({ porKg: v ?? 0 })} />
          </Campo>
        )}
        {(x.tipo === "gratis" || x.tipo === "fixo") && (
          <Campo rotulo={x.tipo === "gratis" ? "Compra mínima" : "Grátis acima de"} ajuda="Vazio = sem mínimo.">
            <Dinheiro valor={x.minimo} mudar={(v) => mudar({ minimo: v })} placeholder="Sem mínimo" />
          </Campo>
        )}
      </div>
    </div>
  );
}

function Pagamentos({ parte: [p, m] }: Parte<"pagamentos">) {
  const gateways = { ...Object.fromEntries(CATALOGO_GATEWAYS.map((g) => [g.id, gatewayPadrao(g.id)])), ...(p.gateways ?? {}) } as Record<GatewayId, GatewayCfg>;

  const mudaGw = (id: GatewayId, patch: Partial<GatewayCfg>) => {
    m({ gateways: { ...gateways, [id]: { ...gateways[id], ...patch } } });
  };

  return (
    <>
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
          <Campo rotulo="Título"><Texto valor={p.pix.titulo} mudar={(v) => m({ pix: { ...p.pix, titulo: v } })} /></Campo>
          <Campo rotulo="Chave Pix" ajuda="CPF/CNPJ, e-mail, telefone (+55…) ou chave aleatória."><Texto valor={p.pix.chave} mudar={(v) => m({ pix: { ...p.pix, chave: v } })} /></Campo>
          <Campo rotulo="Nome de quem recebe" ajuda="Até 25 letras, sem acento."><Texto valor={p.pix.recebedor} mudar={(v) => m({ pix: { ...p.pix, recebedor: v } })} /></Campo>
          <Campo rotulo="Cidade de quem recebe"><Texto valor={p.pix.cidade} mudar={(v) => m({ pix: { ...p.pix, cidade: v } })} /></Campo>
          <Campo rotulo="Desconto no Pix (%)" ajuda="0 = sem desconto."><Numero valor={p.pix.descontoPercentual} mudar={(v) => m({ pix: { ...p.pix, descontoPercentual: Math.min(50, Math.max(0, v ?? 0)) } })} min={0} max={50} /></Campo>
          <Campo rotulo="Instruções" largo><Area valor={p.pix.instrucoes} mudar={(v) => m({ pix: { ...p.pix, instrucoes: v } })} linhas={2} /></Campo>
        </div>
        {p.pix.ativo && !p.pix.chave && <p className="la-erro">Sem chave, o Pix não aparece na loja.</p>}
      </Caixa>
      <Caixa titulo="Combinar pelo WhatsApp" className="la-caixa-config">
        <Liga valor={p.whatsapp.ativo} mudar={(v) => m({ whatsapp: { ...p.whatsapp, ativo: v } })} rotulo="Ativo" ajuda="O pedido fica registrado e a equipe combina o pagamento pelo WhatsApp." />
        <div className="la-grade">
          <Campo rotulo="Título"><Texto valor={p.whatsapp.titulo} mudar={(v) => m({ whatsapp: { ...p.whatsapp, titulo: v } })} /></Campo>
          <Campo rotulo="Instruções" largo><Area valor={p.whatsapp.instrucoes} mudar={(v) => m({ whatsapp: { ...p.whatsapp, instrucoes: v } })} linhas={2} /></Campo>
        </div>
      </Caixa>
      <Caixa titulo="Link genérico de cartão" className="la-caixa-config">
        <Liga valor={p.linkCartao.ativo} mudar={(v) => m({ linkCartao: { ...p.linkCartao, ativo: v } })} rotulo="Ativo" ajuda="Fallback: um único link de pagamento (maquininha, InfinitePay, etc.) se você não usar os gateways acima." />
        <div className="la-grade">
          <Campo rotulo="Título"><Texto valor={p.linkCartao.titulo} mudar={(v) => m({ linkCartao: { ...p.linkCartao, titulo: v } })} /></Campo>
          <Campo rotulo="Link de pagamento"><Texto valor={p.linkCartao.link} mudar={(v) => m({ linkCartao: { ...p.linkCartao, link: v } })} type="url" placeholder="https://" /></Campo>
          <Campo rotulo="Instruções" largo><Area valor={p.linkCartao.instrucoes} mudar={(v) => m({ linkCartao: { ...p.linkCartao, instrucoes: v } })} linhas={2} /></Campo>
        </div>
      </Caixa>
      <Caixa titulo="Transferência bancária" className="la-caixa-config">
        <Liga valor={p.transferencia.ativo} mudar={(v) => m({ transferencia: { ...p.transferencia, ativo: v } })} rotulo="Ativo" />
        <div className="la-grade">
          <Campo rotulo="Título"><Texto valor={p.transferencia.titulo} mudar={(v) => m({ transferencia: { ...p.transferencia, titulo: v } })} /></Campo>
          <Campo rotulo="Dados da conta" largo><Area valor={p.transferencia.dados} mudar={(v) => m({ transferencia: { ...p.transferencia, dados: v } })} linhas={3} placeholder="Banco, agência, conta, titular, CNPJ" /></Campo>
          <Campo rotulo="Instruções" largo><Area valor={p.transferencia.instrucoes} mudar={(v) => m({ transferencia: { ...p.transferencia, instrucoes: v } })} linhas={2} /></Campo>
        </div>
      </Caixa>
      <Caixa titulo="Pagar na retirada" className="la-caixa-config">
        <Liga valor={p.naEntrega.ativo} mudar={(v) => m({ naEntrega: { ...p.naEntrega, ativo: v } })} rotulo="Ativo" />
        <Liga valor={p.naEntrega.soRetirada} mudar={(v) => m({ naEntrega: { ...p.naEntrega, soRetirada: v } })} rotulo="Só para quem escolhe retirar na loja" />
        <div className="la-grade">
          <Campo rotulo="Título"><Texto valor={p.naEntrega.titulo} mudar={(v) => m({ naEntrega: { ...p.naEntrega, titulo: v } })} /></Campo>
          <Campo rotulo="Instruções" largo><Area valor={p.naEntrega.instrucoes} mudar={(v) => m({ naEntrega: { ...p.naEntrega, instrucoes: v } })} linhas={2} /></Campo>
        </div>
      </Caixa>
    </>
  );
}

function Contas({ parte: [c, m] }: Parte<"contas">) {
  return (
    <>
      <Caixa titulo="Finalização da compra" className="la-caixa-config">
        <Liga valor={c.compraSemConta} mudar={(v) => m({ compraSemConta: v })} rotulo="Comprar sem criar conta" ajuda="O cliente só informa nome, e-mail e telefone." />
        <Liga valor={c.exigirTelefone} mudar={(v) => m({ exigirTelefone: v })} rotulo="Exigir telefone (WhatsApp)" />
        <Liga valor={c.exigirCpf} mudar={(v) => m({ exigirCpf: v })} rotulo="Exigir CPF" ajuda="Útil para nota fiscal e envio por transportadora." />
      </Caixa>
      <Caixa titulo="Privacidade" className="la-caixa-config">
        <Campo rotulo="Texto de privacidade na finalização" largo><Area valor={c.textoPrivacidade} mudar={(v) => m({ textoPrivacidade: v })} linhas={3} /></Campo>
        <Campo rotulo="Link dos termos e da política de privacidade" largo><Texto valor={c.linkTermos} mudar={(v) => m({ linkTermos: v })} placeholder="https://" /></Campo>
        <Campo rotulo="Apagar pedidos antigos depois de (dias)" ajuda="0 = guardar sempre. Referência para a limpeza dos dados (LGPD)."><Numero valor={c.guardarPedidosDias} mudar={(v) => m({ guardarPedidosDias: v ?? 0 })} min={0} /></Campo>
      </Caixa>
    </>
  );
}

function Emails({ parte: [e, m] }: Parte<"emails">) {
  const [status, setStatus] = useState<StatusPedido>("pendente");
  const mod = e.modelos[status];
  const mudarMod = (n: Partial<typeof mod>) => m({ modelos: { ...e.modelos, [status]: { ...mod, ...n } } });
  return (
    <>
      <Caixa titulo="Remetente e avisos" className="la-caixa-config">
        <div className="la-grade">
          <Campo rotulo="Nome do remetente"><Texto valor={e.remetenteNome} mudar={(v) => m({ remetenteNome: v })} /></Campo>
          <Campo rotulo="E-mail do remetente"><Texto valor={e.remetenteEmail} mudar={(v) => m({ remetenteEmail: v })} type="email" /></Campo>
          <Campo rotulo="Avisar novos pedidos para" ajuda="E-mail(s) da equipe, separados por vírgula." largo><Texto valor={e.avisarNovoPedido} mudar={(v) => m({ avisarNovoPedido: v })} /></Campo>
          <Campo rotulo="Rodapé das mensagens" largo><Texto valor={e.rodape} mudar={(v) => m({ rodape: v })} /></Campo>
        </div>
      </Caixa>
      <Caixa titulo="Mensagens para o cliente" className="la-caixa-config">
        <p className="la-ajuda">
          Uma mensagem para cada status do pedido. No pedido, os botões “WhatsApp” e “E-mail” já abrem com ela preenchida. Use {"{nome}"}, {"{pedido}"}, {"{total}"}, {"{loja}"}, {"{rastreio}"} e {"{status}"}.
        </p>
        <div className="la-chips">
          {(Object.keys(STATUS_PEDIDO) as StatusPedido[]).map((s) => (
            <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)}>
              {STATUS_PEDIDO[s].nome}
            </button>
          ))}
        </div>
        <Liga valor={mod.ativo} mudar={(v) => mudarMod({ ativo: v })} rotulo="Mensagem ativa" />
        <Campo rotulo="Assunto" largo><Texto valor={mod.assunto} mudar={(v) => mudarMod({ assunto: v })} /></Campo>
        <Campo rotulo="Texto" largo><Area valor={mod.texto} mudar={(v) => mudarMod({ texto: v })} linhas={5} /></Campo>
      </Caixa>
    </>
  );
}

function Avancado({ parte: [a, m] }: Parte<"avancado">) {
  return (
    <Caixa titulo="Avançado" className="la-caixa-config">
      <div className="la-grade">
        <Campo rotulo="Próximo número de pedido" ajuda="Os pedidos seguem a partir deste número."><Numero valor={a.proximoNumero} mudar={(v) => m({ proximoNumero: Math.max(1, v ?? 1) })} min={1} /></Campo>
        <Campo rotulo="Página do carrinho"><Texto valor={a.paginaCarrinho} mudar={(v) => m({ paginaCarrinho: v })} /></Campo>
        <Campo rotulo="Mensagem depois da compra" largo><Area valor={a.textoFinalizar} mudar={(v) => m({ textoFinalizar: v })} linhas={3} /></Campo>
      </div>
    </Caixa>
  );
}
