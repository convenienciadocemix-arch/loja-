import type { Metadata } from "next";
import "../cabecalho.css";
import "../loja.css";
import "../vitrine.css";
import "../conta/conta.css";
import "../institucional.css";
import { PaginaInstitucional } from "@/components/loja/PaginaInstitucional";
import { vitrinePublica } from "@/lib/vitrine-servidor";

export const metadata: Metadata = {
  title: "Como comprar",
  description: "Passo a passo para comprar na loja: carrinho, frete pelo CEP, pagamento com Pix e acompanhamento do pedido.",
  alternates: { canonical: "/como-comprar" },
};

export const dynamic = "force-dynamic";

export default async function PaginaComoComprar() {
  return (
    <PaginaInstitucional inicial={await vitrinePublica()} kicker="Passo a passo" titulo="Como comprar" resumo="Comprar na loja é simples: escolha os produtos, calcule o frete pelo CEP, pague e acompanhe o pedido até chegar.">
      <ol className="pi-passos">
        <li>
          <b>Escolha os produtos</b>
          <p>Navegue pela página inicial ou por <a href="/produtos">todos os produtos</a>, usando os filtros de categoria e preço. Toque em “Adicionar” para colocar no carrinho.</p>
        </li>
        <li>
          <b>Confira o carrinho e o frete</b>
          <p>No <a href="/carrinho">carrinho</a>, ajuste as quantidades e digite seu CEP. As opções de entrega aparecem com preço e prazo.</p>
        </li>
        <li>
          <b>Informe seus dados</b>
          <p>Preencha nome, e-mail, telefone e endereço de entrega. Não é preciso criar conta, mas com uma <a href="/conta">conta</a> você acompanha todos os pedidos.</p>
        </li>
        <li>
          <b>Pague e acompanhe</b>
          <p>Escolha a forma de pagamento e finalize. Depois, acompanhe pelo <a href="/rastrear">rastreio de pedido</a> com o número e o seu e-mail.</p>
        </li>
      </ol>

      <h2>Formas de pagamento</h2>
      <ul>
        <li>
          <strong>Pix:</strong> o QR Code e o código copia e cola aparecem na hora, já com o valor certo. Pagando com Pix você ganha desconto. A equipe confere e confirma o pedido.
        </li>
        <li>
          <strong>Combinar pelo WhatsApp:</strong> a equipe fala com você para combinar o pagamento (Pix ou cartão).
        </li>
      </ul>

      <h2>Entrega</h2>
      <p>Você pode retirar o pedido na loja (Av. Jorge Amado, 475 - Jardim São João) ou receber em casa em Francisco Morato. Também atendemos pelo app 99. O preparo começa depois da confirmação do pagamento.</p>
      <p>Quando houver a opção, você também pode <strong>retirar na loja</strong>, sem custo de entrega. A equipe combina o dia e o horário pelo WhatsApp.</p>

      <h2>Cupom de desconto</h2>
      <p>Tem um cupom? Digite o código no carrinho antes de finalizar. Cadastre seu e-mail no rodapé da loja para ganhar 10% na primeira compra.</p>

      <div className="pi-destaque verde">
        <p>Precisa de ajuda em alguma etapa? Fale com a gente pelo WhatsApp: a equipe ajuda você a concluir a compra.</p>
      </div>
    </PaginaInstitucional>
  );
}
