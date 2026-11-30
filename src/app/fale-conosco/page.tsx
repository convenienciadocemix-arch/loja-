import type { Metadata } from "next";
import "../cabecalho.css";
import "../loja.css";
import "../vitrine.css";
import "../conta/conta.css";
import "../institucional.css";
import { PaginaInstitucional } from "@/components/loja/PaginaInstitucional";
import { vitrinePublica } from "@/lib/vitrine-servidor";
import { FormContato } from "@/components/loja/FormContato";
import { lerMarca } from "@/lib/loja-dados";
import { linkTelefone, linkWhatsapp } from "@/lib/marca";

export const metadata: Metadata = {
  title: "Fale conosco",
  description: "Atendimento da loja: WhatsApp, telefone e e-mail.",
  alternates: { canonical: "/fale-conosco" },
};

export const dynamic = "force-dynamic";

const ZAP = "M4 20l1.3-3.9A8 8 0 1 1 8 19zM9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1a4 4 0 0 1-2-2l1-1-1-2z";
const FONE = "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z";
const EMAIL = "M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM22 8l-10 6L2 8";

export default async function PaginaFaleConosco() {
  const [v, { contato: c }] = await Promise.all([vitrinePublica(), lerMarca()]);
  const zaps = [c.whatsapp, c.whatsapp2].filter(Boolean);
  return (
    <PaginaInstitucional inicial={v} kicker="Atendimento" titulo="Fale conosco" resumo="Dúvidas sobre produtos, pedidos, trocas ou retirada? Escolha o canal que preferir: a equipe da loja responde com carinho.">
      <div className="pi-contatos">
        {zaps.map((n, i) => (
          <a key={n} className="pi-contato zap" href={linkWhatsapp(n)} target="_blank" rel="noopener">
            <span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ZAP} /></svg>
            </span>
            <span>
              <small>WhatsApp{zaps.length > 1 ? ` · linha ${i + 1}` : ""}</small>
              <b>{n}</b>
            </span>
          </a>
        ))}
        {c.telefone && (
          <a className="pi-contato" href={linkTelefone(c.telefone)}>
            <span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={FONE} /></svg>
            </span>
            <span>
              <small>Telefone{c.local ? ` · ${c.local}` : ""}</small>
              <b>{c.telefone}</b>
            </span>
          </a>
        )}
        {c.email && (
          <a className="pi-contato" href={`mailto:${c.email}`}>
            <span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={EMAIL} /></svg>
            </span>
            <span>
              <small>E-mail</small>
              <b>{c.email}</b>
            </span>
          </a>
        )}
      </div>

      {(c.horario || c.endereco) && (
        <div className="pi-destaque">
          {c.horario && (
            <p>
              <strong>Horário de atendimento:</strong> {c.horario}. Mensagens enviadas fora desse horário são respondidas no próximo dia útil.
            </p>
          )}
          {c.endereco && (
            <p>
              <strong>Endereço:</strong> {c.endereco}
            </p>
          )}
        </div>
      )}

      {c.whatsapp && (
        <>
          <h2>Envie sua mensagem</h2>
          <p>Preencha abaixo e a conversa abre no WhatsApp da loja com tudo escrito. Se for sobre um pedido, informe o número para agilizar.</p>
          <FormContato />
        </>
      )}
    </PaginaInstitucional>
  );
}
