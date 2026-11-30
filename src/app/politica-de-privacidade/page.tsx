import type { Metadata } from "next";
import "../cabecalho.css";
import "../loja.css";
import "../vitrine.css";
import "../conta/conta.css";
import "../institucional.css";
import { PaginaInstitucional } from "@/components/loja/PaginaInstitucional";
import { vitrinePublica } from "@/lib/vitrine-servidor";
import { lerMarca } from "@/lib/loja-dados";
import { linkWhatsapp } from "@/lib/marca";

export const metadata: Metadata = {
  title: "Política de privacidade",
  description: "Como a loja coleta, usa e protege os seus dados pessoais, conforme a LGPD.",
  alternates: { canonical: "/politica-de-privacidade" },
};

export const dynamic = "force-dynamic";

export default async function PaginaPrivacidade() {
  const [v, { nome, contato }] = await Promise.all([vitrinePublica(), lerMarca()]);
  return (
    <PaginaInstitucional inicial={v} kicker="Seus dados" titulo="Política de privacidade" resumo="Seus dados servem para processar o seu pedido e falar com você sobre ele. Nada além disso." atualizado="29 de novembro de 2026">
      <p>
        Esta política explica como a loja {nome} trata os dados pessoais de quem compra ou navega no site, de acordo com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018, a LGPD).
      </p>

      <h2>Quais dados coletamos</h2>
      <ul>
        <li><strong>Dados de cadastro e do pedido:</strong> nome, e-mail, telefone, CPF (quando pedido) e endereço de entrega;</li>
        <li><strong>Dados da compra:</strong> produtos, valores, forma de pagamento e situação do pedido;</li>
        <li><strong>Cadastro de novidades:</strong> o e-mail informado no rodapé, se você se cadastrar;</li>
        <li><strong>Dados do navegador:</strong> o carrinho fica guardado no próprio aparelho para não se perder entre as visitas.</li>
      </ul>
      <p>Não guardamos dados de cartão. Pagamentos com cartão, quando houver, são feitos no ambiente seguro do meio de pagamento.</p>

      <h2 id="cookies">Cookies e dados no aparelho</h2>
      <p>
        A loja usa apenas o que é necessário para funcionar: um cookie de sessão quando você entra na sua conta (inclusive pelo login com Google, se você escolher essa opção)
        e o armazenamento do navegador para guardar o carrinho e os dados de entrega que você preencheu. Por serem necessários para a compra, eles não dependem de aceite.
      </p>
      <p>
        <strong>Não usamos cookies de publicidade, de rastreamento nem ferramentas de análise de visitas.</strong> Você pode apagar esses dados a qualquer momento limpando os
        dados do site no navegador ou saindo da sua conta.
      </p>

      <h2>Para que usamos</h2>
      <ul>
        <li>Processar, entregar e dar suporte ao seu pedido;</li>
        <li>Calcular o frete e enviar os dados de entrega à transportadora escolhida;</li>
        <li>Avisar sobre o andamento do pedido por e-mail ou WhatsApp;</li>
        <li>Enviar novidades e promoções, só se você se cadastrou para isso;</li>
        <li>Cumprir obrigações legais e fiscais.</li>
      </ul>

      <h2>Com quem compartilhamos</h2>
      <p>
        Somente com quem precisa dos dados para concluir a sua compra: transportadoras e a plataforma de cálculo de frete (endereço e dados do pacote) e o meio de pagamento. <strong>Não vendemos nem alugamos os seus dados.</strong>
      </p>

      <h2>Por quanto tempo guardamos</h2>
      <p>Guardamos os dados enquanto forem necessários para o atendimento e pelo prazo exigido pela legislação fiscal e de defesa do consumidor.</p>

      <h2>Seus direitos</h2>
      <p>Você pode, a qualquer momento, pedir para:</p>
      <ul>
        <li>Saber quais dados temos sobre você e receber uma cópia;</li>
        <li>Corrigir dados incompletos ou desatualizados;</li>
        <li>Excluir dados que não precisamos mais guardar por lei;</li>
        <li>Deixar de receber novidades e promoções.</li>
      </ul>
      <p>
        Para isso, {contato.email || contato.whatsapp ? "escreva para" : "use a página"}{" "}
        {contato.email && <a href={`mailto:${contato.email}`}>{contato.email}</a>}
        {contato.email && contato.whatsapp && " ou fale pelo "}
        {contato.whatsapp && (
          <a href={linkWhatsapp(contato.whatsapp)} target="_blank" rel="noopener">
            WhatsApp
          </a>
        )}
        {!contato.email && !contato.whatsapp && <a href="/fale-conosco">Fale conosco</a>}.
      </p>

      <h2>Segurança</h2>
      <p>O site usa conexão criptografada (HTTPS) e o acesso aos dados é restrito à equipe responsável pela loja.</p>
    </PaginaInstitucional>
  );
}
