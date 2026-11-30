import padrao from "@/modelo/marca-padrao.json";

/**
 * Identidade da loja: tudo o que muda de um cliente para outro (nome, logos, favicon, prévia de link,
 * contatos, redes e rodapé). Fica em loja.json (config.marca) e é editada no painel, em "Marca e rodapé",
 * ou pelo comando `npm run marca`.
 */
export type LinkMarca = { nome: string; link: string };
export type Marca = {
  nome: string;
  /** Descrição usada no Google e na prévia de links. */
  descricao: string;
  logo: { tipo: "texto" | "imagem"; texto: string; destaque: string; imagem: string; altura: number };
  logoRodape: string;
  favicon: string;
  /** Imagem de prévia ao compartilhar o link (1200×630 ou 1024×576). Vazio = gerada com o nome da loja. */
  previa: string;
  contato: { telefone: string; local: string; whatsapp: string; whatsapp2: string; email: string; horario: string; endereco: string; documento: string };
  redes: { instagram: string; facebook: string; youtube: string; tiktok: string; x: string };
  topo: { textoRedes: string; links: LinkMarca[] };
  rodape: {
    newsletter: boolean;
    newsletterTitulo: string;
    newsletterDestaque: string;
    newsletterTexto: string;
    pagamentos: string[];
    seguranca: boolean;
    /** {ano} e {nome} são trocados pelo ano atual e pelo nome da loja. */
    textoLegal: string;
    creditoTexto: string;
    creditoLink: string;
  };
  sobre: { titulo: string; texto: string };
  radio: { ativo: boolean; nome: string; stream: string };
};

export const MARCA_PADRAO = padrao as Marca;

export const digitos = (t: string) => t.replace(/\D/g, "");

/** Telefone brasileiro com DDI: "(11) 98888-7777" vira "5511988887777". */
export function comDdi(t: string) {
  const d = digitos(t);
  return d.length === 10 || d.length === 11 ? `55${d}` : d;
}

export const linkTelefone = (t: string) => `tel:+${comDdi(t)}`;
export const linkWhatsapp = (t: string, texto?: string) => `https://wa.me/${comDdi(t)}${texto ? `?text=${encodeURIComponent(texto)}` : ""}`;

export const faviconDe = (m: Marca) => m.favicon || "/marca/favicon.png";
export const previaDe = (m: Marca) => m.previa || "/marca/previa.jpg";
export const textoLegal = (m: Marca) => m.rodape.textoLegal.replaceAll("{ano}", String(new Date().getFullYear())).replaceAll("{nome}", m.nome);

const ICONES_REDES = {
  instagram: { nome: "Instagram", d: ["M7.5 3.5h9a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4h-9a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4z", "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M17.2 6.8h.01"] },
  facebook: { nome: "Facebook", d: ["M15 3.5h-2.2A3.8 3.8 0 0 0 9 7.3V10H6.5v3.5H9v7h3.5v-7h2.4l.6-3.5h-3V7.6a1 1 0 0 1 1-1H15z"] },
  youtube: { nome: "YouTube", d: ["M2.8 8.6a3 3 0 0 1 2.6-2.9C7.4 5.4 9.7 5.3 12 5.3s4.6.1 6.6.4a3 3 0 0 1 2.6 2.9v6.8a3 3 0 0 1-2.6 2.9c-2 .3-4.3.4-6.6.4s-4.6-.1-6.6-.4a3 3 0 0 1-2.6-2.9z", "M10.2 9.4v5.2l4.4-2.6z"] },
  tiktok: { nome: "TikTok", d: ["M13.5 3.5v11.2a3.3 3.3 0 1 1-3.3-3.3", "M13.5 3.5a4.8 4.8 0 0 0 4.8 4.8"] },
  x: { nome: "X", d: ["M4 4l11.7 16H20L8.3 4ZM20 4l-6.6 7.5M4 20l6.6-7.5"] },
} as const;
const ICONE_WHATSAPP = ["M4 20l1.2-3.7A8.2 8.2 0 1 1 8 19z", "M9.2 9.3c0 3 2.5 5.5 5.5 5.5l1-1.4-2-1-.9.9a4 4 0 0 1-2.1-2.1l.9-.9-1-2z"];

export type Rede = { nome: string; href: string; d: readonly string[] };

/** Redes preenchidas na marca (as vazias não aparecem), com o WhatsApp principal no fim. */
export function redesDaMarca(m: Marca): Rede[] {
  const lista: Rede[] = (Object.keys(ICONES_REDES) as (keyof typeof ICONES_REDES)[])
    .filter((k) => m.redes[k]?.trim())
    .map((k) => ({ nome: ICONES_REDES[k].nome, href: m.redes[k].trim(), d: ICONES_REDES[k].d }));
  if (m.contato.whatsapp.trim()) lista.push({ nome: "WhatsApp", href: linkWhatsapp(m.contato.whatsapp), d: ICONE_WHATSAPP });
  return lista;
}
