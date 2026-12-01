/** Endereços amigáveis da loja (sem "#"), usados nos links, no sitemap e nas tags canonical. */
export const urlProduto = (slug: string) => `/produto/${slug}/`;
export const urlCategoria = (slug: string) => `/categoria/${slug}/`;

const FIXOS: Record<string, string> = {
  "": "/produtos/",
  topo: "/",
  catalogo: "/produtos/",
  produtos: "/produtos/",
  destaques: "/produtos/",
  ofertas: "/ofertas/",
  "mais-vendidos": "/mais-vendidos/",
};

/**
 * Converte links antigos com âncora ("#cat-livros", "#terco-x", "/#ofertas", "/produtos/?cat=livros")
 * no endereço amigável equivalente. Links externos e caminhos normais passam sem mudança.
 */
export function linkAmigavel(link?: string | null): string {
  const l = (link ?? "").trim();
  if (/^(https?:|mailto:|tel:)/i.test(l)) return l;
  const cat = l.match(/^\/produtos\?cat=([^&#]+)$/);
  if (cat) return urlCategoria(decodeURIComponent(cat[1]));
  const ancora = l.match(/^\/?#(.*)$/);
  // Páginas da loja sempre com barra final (o site exportado usa /pagina/; sem a barra o servidor redireciona)
  if (!ancora && l) return l.replace(/^(\/(?:produto|categoria)\/[^/?#]+|\/(?:produtos|ofertas|mais-vendidos|quem-somos|fale-conosco|como-comprar|rastrear|carrinho|conta))(?=[?#]|$)/, "$1/");
  const h = decodeURIComponent(ancora ? ancora[1] : "");
  if (h in FIXOS) return FIXOS[h];
  if (h.startsWith("cat-")) return urlCategoria(h.slice(4));
  return urlProduto(h);
}

/** Texto padrão da página de categoria (quando a categoria não tem descrição própria). */
export const textoCategoria = (nome: string, descricao: string | undefined, qtd: number) =>
  descricao?.trim() || `${qtd} ${qtd === 1 ? "opção" : "opções"} de ${nome.toLowerCase()} na Doce Mix, com retirada na loja, entrega em Francisco Morato e pagamento por Pix.`;
