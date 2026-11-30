import type { Metadata } from "next";
import "../cabecalho.css";
import "../loja.css";
import "../vitrine.css";
import "../conta/conta.css";
import "../institucional.css";
import { PaginaInstitucional } from "@/components/loja/PaginaInstitucional";
import { vitrinePublica } from "@/lib/vitrine-servidor";

export const metadata: Metadata = {
  title: "Política de trocas",
  description: "Como trocar um produto da loja: prazos, condições e passo a passo.",
  alternates: { canonical: "/politica-de-trocas" },
};

export const dynamic = "force-dynamic";

export default async function PaginaTrocas() {
  return (
    <PaginaInstitucional inicial={await vitrinePublica()} kicker="Trocas" titulo="Política de trocas" resumo="Queremos que você fique feliz com a sua compra. Se precisar trocar, explicamos aqui como funciona." atualizado="28 de novembro de 2026">
      <h2>Produto com defeito</h2>
      <p>
        Se o produto chegar com defeito ou avariado, avise a gente em até <strong>30 dias</strong> do recebimento (produtos não duráveis) ou <strong>90 dias</strong> (produtos duráveis), como prevê o Código de Defesa do Consumidor. Nesses casos, o envio da troca é por nossa conta.
      </p>
      <p>Você pode escolher entre a troca pelo mesmo produto, outro produto de mesmo valor ou a devolução do valor pago, se a troca não for possível.</p>

      <h2>Troca por tamanho ou modelo</h2>
      <p>
        Peças de vestuário e outros produtos podem ser trocados por outro tamanho ou modelo em até <strong>30 dias</strong> do recebimento, desde que:
      </p>
      <ul>
        <li>O produto não tenha sido usado nem lavado;</li>
        <li>Esteja com as etiquetas e na embalagem original;</li>
        <li>Venha acompanhado do número do pedido.</li>
      </ul>
      <p>A troca depende do estoque. O valor do envio da troca é combinado com a equipe pelo WhatsApp.</p>

      <h2>Como pedir a troca</h2>
      <ol className="pi-passos">
        <li>
          <b>Fale com a gente</b>
          <p>Mande uma mensagem pelo WhatsApp ou pelo <a href="/fale-conosco">Fale conosco</a> com o número do pedido e o motivo.</p>
        </li>
        <li>
          <b>Envie fotos, se houver defeito</b>
          <p>Fotos do produto e da embalagem ajudam a resolver mais rápido.</p>
        </li>
        <li>
          <b>Devolva o produto</b>
          <p>Passamos as instruções de envio ou combinamos a entrega na loja.</p>
        </li>
        <li>
          <b>Receba o novo produto</b>
          <p>Assim que o produto chega e é conferido, enviamos a troca.</p>
        </li>
      </ol>

      <div className="pi-destaque ouro">
        <p>Mudou de ideia e não quer mais o produto? Veja a página de <a href="/devolucoes">devoluções</a>: você tem 7 dias para desistir da compra.</p>
      </div>
    </PaginaInstitucional>
  );
}
