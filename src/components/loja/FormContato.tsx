"use client";

import { type FormEvent, useState } from "react";
import { linkWhatsapp } from "@/lib/marca";
import { useMarca } from "./MarcaContexto";

const ASSUNTOS = ["Dúvida sobre um produto", "Meu pedido", "Troca ou devolução", "Cancelamento", "Retirada na loja", "Outro assunto"];

/** Formulário do Fale conosco: monta a mensagem e abre a conversa no WhatsApp da loja. */
export function FormContato() {
  const { contato } = useMarca();
  const [nome, setNome] = useState("");
  const [assunto, setAssunto] = useState(ASSUNTOS[0]);
  const [pedido, setPedido] = useState("");
  const [mensagem, setMensagem] = useState("");

  function enviar(e: FormEvent) {
    e.preventDefault();
    const linhas = [`Olá! Meu nome é ${nome.trim()}.`, `Assunto: ${assunto}`, pedido.trim() ? `Pedido: ${pedido.trim()}` : null, "", mensagem.trim()].filter((l) => l !== null);
    window.open(linkWhatsapp(contato.whatsapp, linhas.join("\n")), "_blank", "noopener");
  }

  return (
    <form className="pi-form" onSubmit={enviar}>
      <label>
        Seu nome
        <input value={nome} onChange={(e) => setNome(e.target.value)} required autoComplete="name" maxLength={80} />
      </label>
      <label>
        Assunto
        <select value={assunto} onChange={(e) => setAssunto(e.target.value)}>
          {ASSUNTOS.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
      </label>
      <label className="largo">
        Número do pedido (se tiver)
        <input value={pedido} onChange={(e) => setPedido(e.target.value)} placeholder="Ex.: 1023" maxLength={20} />
      </label>
      <label className="largo">
        Mensagem
        <textarea value={mensagem} onChange={(e) => setMensagem(e.target.value)} required maxLength={1500} />
      </label>
      <button type="submit" disabled={!nome.trim() || !mensagem.trim()}>
        Enviar pelo WhatsApp
      </button>
      <p className="largo">A conversa abre no WhatsApp com a sua mensagem pronta. É só tocar em enviar.</p>
    </form>
  );
}
