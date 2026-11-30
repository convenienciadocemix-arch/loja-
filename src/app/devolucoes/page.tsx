import type { Metadata } from "next";
import "../cabecalho.css";
import "../loja.css";
import "../vitrine.css";
import "../conta/conta.css";
import "../institucional.css";
import { PaginaInstitucional } from "@/components/loja/PaginaInstitucional";
import { vitrinePublica } from "@/lib/vitrine-servidor";

export const metadata: Metadata = {
  title: "Devoluções",
  description: "Direito de arrependimento e devolução de produtos comprados na loja.",
  alternates: { canonical: "/devolucoes" },
};

export const dynamic = "force-dynamic";

export default async function PaginaDevolucoes() {
  return (
    <PaginaInstitucional inicial={await vitrinePublica()} kicker="Devoluções" titulo="Devoluções" resumo="Comprou e se arrependeu? Você pode desistir da compra em até 7 dias depois de receber o produto." atualizado="28 de novembro de 2026">
      <h2>Direito de arrependimento</h2>
      <p>
        Pelo artigo 49 do Código de Defesa do Consumidor, compras feitas pela internet podem ser canceladas em até <strong>7 dias corridos</strong> a partir do recebimento do produto, sem precisar explicar o motivo.
      </p>
      <div className="pi-destaque verde">
        <p>Na desistência dentro do prazo, devolvemos <strong>o valor total pago, inclusive o frete</strong>.</p>
      </div>

      <h2>Condições</h2>
      <ul>
        <li>O produto deve voltar sem sinais de uso, com acessórios, etiquetas e embalagem original;</li>
        <li>Informe o número do pedido ao pedir a devolução;</li>
        <li>O pedido de devolução precisa ser feito dentro dos 7 dias do recebimento.</li>
      </ul>

      <h2>Como devolver</h2>
      <ol className="pi-passos">
        <li>
          <b>Avise a equipe</b>
          <p>Fale pelo WhatsApp ou pelo <a href="/fale-conosco">Fale conosco</a> dentro do prazo, com o número do pedido.</p>
        </li>
        <li>
          <b>Receba as instruções</b>
          <p>Enviamos a forma de postagem sem custo para você ou combinamos a entrega na loja.</p>
        </li>
        <li>
          <b>Envie o produto</b>
          <p>Embale bem o produto, de preferência na embalagem em que ele chegou.</p>
        </li>
        <li>
          <b>Receba o reembolso</b>
          <p>Conferido o produto, devolvemos o valor pela mesma forma de pagamento.</p>
        </li>
      </ol>

      <h2>Prazos do reembolso</h2>
      <ul>
        <li><strong>Pix ou transferência:</strong> devolução na conta usada no pagamento em até 7 dias úteis depois que o produto chega e é conferido;</li>
        <li><strong>Cartão de crédito:</strong> o estorno é pedido à operadora e pode aparecer em até duas faturas, conforme o banco.</li>
      </ul>
    </PaginaInstitucional>
  );
}
