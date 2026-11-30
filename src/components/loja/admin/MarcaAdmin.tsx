"use client";

import { useState } from "react";
import { faviconDe, type Marca } from "@/lib/marca";
import { Imagem } from "./Aparencia";
import type { PropsSecao } from "./PainelLoja";
import { Area, Caixa, Campo, Escolha, Etiquetas, Liga, Numero, Texto } from "./ui";

/** Marca e rodapé: nome, logos, favicon, prévia de link, contatos, redes, faixa do topo, rodapé e "Quem somos". */
export function MarcaAdmin({ dados, agir }: PropsSecao) {
  const [m, setM] = useState<Marca>(dados.config.marca);
  const [salvando, setSalvando] = useState(false);
  const mudou = JSON.stringify(m) !== JSON.stringify(dados.config.marca);

  function parte<K extends keyof Marca>(k: K) {
    return (n: Partial<Marca[K]>) => setM((x) => ({ ...x, [k]: { ...(x[k] as object), ...n } }));
  }
  const logo = parte("logo");
  const contato = parte("contato");
  const redes = parte("redes");
  const topo = parte("topo");
  const rodape = parte("rodape");
  const sobre = parte("sobre");
  const radio = parte("radio");

  const salvar = async () => {
    setSalvando(true);
    const cfg = dados.config;
    const remetente = cfg.emails.remetenteNome === cfg.marca.nome || !cfg.emails.remetenteNome ? m.nome : cfg.emails.remetenteNome;
    await agir({ acao: "salvar-config", config: { ...cfg, marca: m, geral: { ...cfg.geral, nome: m.nome }, emails: { ...cfg.emails, remetenteNome: remetente } } }, "Marca e rodapé salvos.");
    setSalvando(false);
  };

  return (
    <>
      <div className="la-titulo">
        <h1>Marca e rodapé</h1>
        <a href="/" target="_blank" rel="noopener" className="la-btn">
          Ver a loja
        </a>
      </div>
      <p className="la-ajuda">Tudo o que identifica a loja: nome, logos, ícone da aba, imagem de prévia no WhatsApp, contatos, redes sociais e rodapé. Banners e mini banners ficam em Aparência da loja.</p>

      <Caixa titulo="Nome e logo">
        <div className="la-marca-previa" aria-label="Prévia do logo no cabeçalho">
          {m.logo.tipo === "imagem" && m.logo.imagem ? (
            <img src={m.logo.imagem} alt="" style={{ height: m.logo.altura || 44 }} />
          ) : (
            <span className="la-marca-previa-txt">
              {m.logo.texto}
              <em>{m.logo.destaque}</em>
            </span>
          )}
        </div>
        <div className="la-grade">
          <Campo rotulo="Nome da loja" ajuda="Aparece no título das páginas, no Google, nos e-mails e no rodapé.">
            <Texto valor={m.nome} mudar={(v) => setM((x) => ({ ...x, nome: v }))} />
          </Campo>
          <Campo rotulo="Logo do cabeçalho">
            <Escolha valor={m.logo.tipo} mudar={(v) => logo({ tipo: v })} opcoes={[["texto", "Texto (duas partes)"], ["imagem", "Imagem enviada"]]} />
          </Campo>
          <Campo rotulo="Descrição da loja" largo ajuda="Uma ou duas frases. Vai para o Google e para a prévia de links (até uns 160 caracteres).">
            <Area valor={m.descricao} mudar={(v) => setM((x) => ({ ...x, descricao: v }))} linhas={2} />
          </Campo>
          {m.logo.tipo === "texto" ? (
            <>
              <Campo rotulo="Texto do logo (branco)"><Texto valor={m.logo.texto} mudar={(v) => logo({ texto: v })} /></Campo>
              <Campo rotulo="Segunda parte (amarela)"><Texto valor={m.logo.destaque} mudar={(v) => logo({ destaque: v })} /></Campo>
            </>
          ) : (
            <>
              <div className="largo">
                <Imagem rotulo="Imagem do logo" valor={m.logo.imagem} mudar={(v) => logo({ imagem: v })} ajuda="PNG ou WEBP com fundo transparente, de preferência na horizontal. O fundo do cabeçalho é azul." />
              </div>
              <Campo rotulo="Altura do logo (pixels)" ajuda="No celular fica no máximo 36 px.">
                <Numero valor={m.logo.altura} mudar={(v) => logo({ altura: v ?? 44 })} min={24} max={90} />
              </Campo>
            </>
          )}
        </div>
      </Caixa>

      <Caixa titulo="Logo do rodapé, ícone da aba e prévia de link">
        <div className="la-grade">
          <Imagem rotulo="Logo do rodapé (opcional)" valor={m.logoRodape} mudar={(v) => setM((x) => ({ ...x, logoRodape: v }))} ajuda="Aparece ao lado do texto de direitos, no fim da página (fundo claro)." />
          <div className="la-campo">
            <Imagem rotulo="Favicon (ícone da aba)" valor={m.favicon} mudar={(v) => setM((x) => ({ ...x, favicon: v }))} ajuda="PNG quadrado, 512×512. Vazio = a inicial do nome da loja." />
            {!m.favicon && (
              <span className="la-imagem-previa la-favicon-previa">
                <img src={faviconDe(m)} alt="Favicon gerado" />
              </span>
            )}
          </div>
          <div className="largo">
            <Imagem rotulo="Imagem de prévia (WhatsApp, Facebook, X)" valor={m.previa} mudar={(v) => setM((x) => ({ ...x, previa: v }))} ajuda="JPG ou PNG de 1200×630 (ou 1024×576). Vazio = gerada com o logo e a descrição da loja." />
          </div>
        </div>
      </Caixa>

      <Caixa titulo="Contatos">
        <p className="la-ajuda">Aparecem no cabeçalho (Central de Atendimento), no rodapé, no Fale conosco e na barra do celular. Campo vazio não aparece.</p>
        <div className="la-grade">
          <Campo rotulo="WhatsApp principal" ajuda="Com DDD. Recebe os pedidos e o formulário do Fale conosco."><Texto valor={m.contato.whatsapp} mudar={(v) => contato({ whatsapp: v })} placeholder="(11) 90000-0000" inputMode="tel" /></Campo>
          <Campo rotulo="WhatsApp 2 (opcional)"><Texto valor={m.contato.whatsapp2} mudar={(v) => contato({ whatsapp2: v })} placeholder="(11) 90000-0000" inputMode="tel" /></Campo>
          <Campo rotulo="Telefone"><Texto valor={m.contato.telefone} mudar={(v) => contato({ telefone: v })} placeholder="(11) 3000-0000" inputMode="tel" /></Campo>
          <Campo rotulo="Cidade do telefone (etiqueta)"><Texto valor={m.contato.local} mudar={(v) => contato({ local: v })} placeholder="São Paulo" /></Campo>
          <Campo rotulo="E-mail"><Texto valor={m.contato.email} mudar={(v) => contato({ email: v })} type="email" placeholder="contato@sualoja.com.br" /></Campo>
          <Campo rotulo="Horário de atendimento"><Texto valor={m.contato.horario} mudar={(v) => contato({ horario: v })} placeholder="seg a sex das 9h às 18h" /></Campo>
          <Campo rotulo="Endereço (opcional)" largo><Texto valor={m.contato.endereco} mudar={(v) => contato({ endereco: v })} placeholder="Rua, número, bairro, cidade/UF" /></Campo>
          <Campo rotulo="CNPJ ou razão social (opcional)" largo ajuda="Vai no rodapé, ao lado dos direitos."><Texto valor={m.contato.documento} mudar={(v) => contato({ documento: v })} placeholder="Sua Empresa Ltda · CNPJ 00.000.000/0001-00" /></Campo>
        </div>
      </Caixa>

      <Caixa titulo="Redes sociais">
        <p className="la-ajuda">Cole o endereço completo do perfil. As vazias não aparecem. O WhatsApp principal entra sozinho na lista.</p>
        <div className="la-grade">
          <Campo rotulo="Instagram"><Texto valor={m.redes.instagram} mudar={(v) => redes({ instagram: v })} placeholder="https://www.instagram.com/sualoja" /></Campo>
          <Campo rotulo="Facebook"><Texto valor={m.redes.facebook} mudar={(v) => redes({ facebook: v })} placeholder="https://www.facebook.com/sualoja" /></Campo>
          <Campo rotulo="YouTube"><Texto valor={m.redes.youtube} mudar={(v) => redes({ youtube: v })} placeholder="https://www.youtube.com/@sualoja" /></Campo>
          <Campo rotulo="TikTok"><Texto valor={m.redes.tiktok} mudar={(v) => redes({ tiktok: v })} placeholder="https://www.tiktok.com/@sualoja" /></Campo>
          <Campo rotulo="X (Twitter)"><Texto valor={m.redes.x} mudar={(v) => redes({ x: v })} placeholder="https://x.com/sualoja" /></Campo>
        </div>
      </Caixa>

      <Caixa titulo="Faixa do topo">
        <div className="la-grade">
          <Campo rotulo="Texto antes das redes" largo><Texto valor={m.topo.textoRedes} mudar={(v) => topo({ textoRedes: v })} /></Campo>
        </div>
        <p className="la-rotulo">Links extras (entre “Acompanhar pedido” e “Fale conosco”)</p>
        <div className="la-pilha">
          {m.topo.links.map((l, i) => (
            <div key={i} className="la-linha">
              <Texto valor={l.nome} mudar={(v) => topo({ links: m.topo.links.map((x, j) => (j === i ? { ...x, nome: v } : x)) })} placeholder="Nome" aria-label={`Link ${i + 1}: nome`} />
              <Texto valor={l.link} mudar={(v) => topo({ links: m.topo.links.map((x, j) => (j === i ? { ...x, link: v } : x)) })} placeholder="/quem-somos ou https://…" aria-label={`Link ${i + 1}: endereço`} />
              <button type="button" className="la-perigo-link" onClick={() => topo({ links: m.topo.links.filter((_, j) => j !== i) })}>
                Remover
              </button>
            </div>
          ))}
          <button type="button" className="la-btn" onClick={() => topo({ links: [...m.topo.links, { nome: "", link: "" }] })} disabled={m.topo.links.length >= 4}>
            Adicionar link
          </button>
        </div>
      </Caixa>

      <Caixa titulo="Rodapé">
        <Liga valor={m.rodape.newsletter} mudar={(v) => rodape({ newsletter: v })} rotulo="Faixa de cadastro de e-mail com cupom" ajuda="Quem se cadastra recebe o cupom BEMVINDO10 (10%), que você controla em Cupons." />
        {m.rodape.newsletter && (
          <div className="la-grade">
            <Campo rotulo="Título"><Texto valor={m.rodape.newsletterTitulo} mudar={(v) => rodape({ newsletterTitulo: v })} /></Campo>
            <Campo rotulo="Destaque do título (laranja)"><Texto valor={m.rodape.newsletterDestaque} mudar={(v) => rodape({ newsletterDestaque: v })} /></Campo>
            <Campo rotulo="Texto" largo><Texto valor={m.rodape.newsletterTexto} mudar={(v) => rodape({ newsletterTexto: v })} /></Campo>
          </div>
        )}
        <Campo rotulo="Formas de pagamento (selos)" ajuda="Digite e aperte Enter. Ex.: Pix, Cartão, Boleto, WhatsApp.">
          <Etiquetas valores={m.rodape.pagamentos} mudar={(v) => rodape({ pagamentos: v })} sugestoes={["Pix", "Cartão de crédito", "Cartão de débito", "Boleto", "WhatsApp", "Dinheiro"]} />
        </Campo>
        <Liga valor={m.rodape.seguranca} mudar={(v) => rodape({ seguranca: v })} rotulo="Selos de segurança (Google Site seguro e SSL)" />
        <div className="la-grade">
          <Campo rotulo="Texto de direitos" largo ajuda="{ano} vira o ano atual e {nome} o nome da loja."><Texto valor={m.rodape.textoLegal} mudar={(v) => rodape({ textoLegal: v })} /></Campo>
          <Campo rotulo="Desenvolvido por (texto)" ajuda="Vazio = não aparece."><Texto valor={m.rodape.creditoTexto} mudar={(v) => rodape({ creditoTexto: v })} /></Campo>
          <Campo rotulo="Desenvolvido por (link)"><Texto valor={m.rodape.creditoLink} mudar={(v) => rodape({ creditoLink: v })} placeholder="https://" /></Campo>
        </div>
      </Caixa>

      <Caixa titulo="Página Quem somos">
        <div className="la-grade">
          <Campo rotulo="Título"><Texto valor={m.sobre.titulo} mudar={(v) => sobre({ titulo: v })} /></Campo>
          <Campo rotulo="Texto" largo ajuda="Separe os parágrafos com uma linha em branco. Comece a linha com ## para subtítulo e com - para lista.">
            <Area valor={m.sobre.texto} mudar={(v) => sobre({ texto: v })} linhas={10} />
          </Campo>
        </div>
      </Caixa>

      <Caixa titulo="Rádio ou áudio ao vivo (opcional)">
        <Liga valor={m.radio.ativo} mudar={(v) => radio({ ativo: v })} rotulo="Mostrar o botão “Ouvir ao vivo” no menu" ajuda="Para lojas de rádios, igrejas ou eventos com transmissão de áudio." />
        {m.radio.ativo && (
          <div className="la-grade">
            <Campo rotulo="Nome"><Texto valor={m.radio.nome} mudar={(v) => radio({ nome: v })} /></Campo>
            <Campo rotulo="Endereço do áudio (stream)"><Texto valor={m.radio.stream} mudar={(v) => radio({ stream: v })} placeholder="https://…/stream" /></Campo>
          </div>
        )}
      </Caixa>

      <p className="la-ajuda">
        <button type="button" className="la-perigo-link" onClick={() => confirm("Voltar a marca e o rodapé ao padrão do modelo? Logos, contatos e textos voltam ao original.") && agir({ acao: "restaurar-config", parte: "marca" }, "Marca voltou ao padrão.")}>
          Restaurar o padrão do modelo
        </button>
      </p>

      <div className={`la-salvar-fixo${mudou ? " mudou" : ""}`}>
        <span>{mudou ? "Há alterações não salvas." : "Tudo salvo."}</span>
        {mudou && (
          <button type="button" className="la-btn" onClick={() => setM(dados.config.marca)}>
            Desfazer
          </button>
        )}
        <button type="button" className="la-btn la-btn-pri" onClick={salvar} disabled={!mudou || !m.nome.trim() || salvando}>
          {salvando ? "Salvando…" : "Salvar e publicar"}
        </button>
      </div>
    </>
  );
}
