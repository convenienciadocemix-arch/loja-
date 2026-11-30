import type { Metadata } from "next";
import "../cabecalho.css";
import "../loja.css";
import "../vitrine.css";
import "../conta/conta.css";
import "../institucional.css";
import { PaginaInstitucional } from "@/components/loja/PaginaInstitucional";
import { vitrinePublica } from "@/lib/vitrine-servidor";

export const metadata: Metadata = {
  title: "Cancelamentos",
  description: "Como cancelar um pedido na loja e como funciona o reembolso.",
  alternates: { canonical: "/cancelamentos" },
};

export const dynamic = "force-dynamic";

export default async function PaginaCancelamentos() {
  return (
    <PaginaInstitucional inicial={await vitrinePublica()} kicker="Cancelamentos" titulo="Cancelamentos" resumo="Precisa cancelar um pedido? Veja como fazer em cada etapa e quando o valor é devolvido." atualizado="28 de novembro de 2026">
      <h2>Antes do envio</h2>
      <p>
        Enquanto o pedido ainda não foi enviado, é só pedir o cancelamento pelo WhatsApp ou pelo <a href="/fale-conosco">Fale conosco</a>, informando o número do pedido. Se o pagamento já tiver sido feito, devolvemos o <strong>valor integral</strong>.
      </p>

      <h2>Depois do envio</h2>
      <p>
        Se o pedido já saiu para entrega, ele não pode mais ser interrompido. Quando receber, você pode usar o seu <a href="/devolucoes">direito de arrependimento</a> em até 7 dias e receber o valor de volta, inclusive o frete.
      </p>

      <h2>Pedidos sem pagamento</h2>
      <p>Pedidos que não forem pagos podem ser cancelados pela loja, e os produtos voltam a ficar disponíveis para outras pessoas. Se ainda quiser os itens, é só fazer um novo pedido.</p>

      <h2>Cancelamento pela loja</h2>
      <p>Em casos raros, como falta de estoque ou problema na entrega, a loja pode cancelar o pedido. Nesses casos, avisamos você e devolvemos todo o valor pago.</p>

      <h2>Reembolso</h2>
      <ul>
        <li><strong>Pix ou transferência:</strong> em até 7 dias úteis depois do cancelamento confirmado, na conta usada no pagamento;</li>
        <li><strong>Cartão de crédito:</strong> estorno pedido à operadora, que pode aparecer em até duas faturas.</li>
      </ul>

      <div className="pi-destaque">
        <p>Você acompanha a situação do pedido a qualquer momento em <a href="/rastrear">Acompanhar pedido</a>.</p>
      </div>
    </PaginaInstitucional>
  );
}
