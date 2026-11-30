/**
 * Produtos de exemplo do modelo: aparecem só enquanto a loja não tem catálogo salvo, para mostrar
 * o layout completo. Exclua ou edite no painel (Produtos) e cadastre os produtos reais do cliente.
 * Preço `null` = sob consulta (orçamento).
 */
export type Produto = {
  slug: string;
  nome: string;
  descricao: string;
  /** Em centavos; null quando o preço é combinado pelo WhatsApp. */
  preco: number | null;
  precoPromo?: number;
  categoria: string;
  imagem: string;
  destaque?: boolean;
};

const D = (t: string) => `${t} Produto de exemplo da Conveniência Doce Mix: troque nome, fotos, preço e descrição no painel, em Produtos.`;

export const PRODUTOS: Produto[] = [
  { slug: "acai-500ml", nome: "Açaí 500 ml com complementos", descricao: D("Açaí cremoso com banana, granola e leite condensado."), preco: 2200, precoPromo: 1990, categoria: "Açaí", imagem: "/produtos/acai.svg", destaque: true },
  { slug: "acai-300ml", nome: "Açaí 300 ml", descricao: D("Açaí puro batido na hora, monte do seu jeito."), preco: 1500, categoria: "Açaí", imagem: "/produtos/acai.svg" },
  { slug: "sorvete-casquinha", nome: "Sorvete de casquinha morango", descricao: D("Duas bolas de sorvete de morango na casquinha crocante."), preco: 900, categoria: "Sorvetes", imagem: "/produtos/sorvete.svg", destaque: true },
  { slug: "picole-chocolate", nome: "Picolé de chocolate", descricao: D("Picolé cremoso de chocolate."), preco: 600, precoPromo: 500, categoria: "Sorvetes", imagem: "/produtos/picole.svg" },
  { slug: "barra-chocolate-ao-leite", nome: "Barra de chocolate ao leite 90 g", descricao: D("Chocolate ao leite para matar a vontade de doce."), preco: 790, categoria: "Chocolates", imagem: "/produtos/chocolate.svg", destaque: true },
  { slug: "pirulito-espiral", nome: "Pirulito espiral gigante", descricao: D("Pirulito colorido de frutas."), preco: 450, categoria: "Balas e doces", imagem: "/produtos/pirulito.svg" },
  { slug: "balas-sortidas", nome: "Balas de goma sortidas 100 g", descricao: D("Balas de goma de vários sabores."), preco: 650, precoPromo: 550, categoria: "Balas e doces", imagem: "/produtos/balas.svg", destaque: true },
  { slug: "chicletes-sortidos", nome: "Chicletes sortidos", descricao: D("Chicletes de hortelã, tutti-frutti e menta."), preco: 300, categoria: "Chicletes", imagem: "/produtos/chiclete.svg" },
  { slug: "salgadinho-crocante", nome: "Salgadinho crocante 120 g", descricao: D("Salgadinho de milho sabor queijo."), preco: 890, categoria: "Salgadinhos", imagem: "/produtos/salgadinho.svg", destaque: true },
  { slug: "refrigerante-lata", nome: "Refrigerante lata 350 ml gelado", descricao: D("Refrigerante bem gelado."), preco: 600, categoria: "Bebidas", imagem: "/produtos/refrigerante.svg" },
  { slug: "biscoito-cookie", nome: "Cookies com gotas de chocolate", descricao: D("Pacote de cookies crocantes."), preco: 750, categoria: "Biscoitos", imagem: "/produtos/biscoito.svg" },
  { slug: "cesta-presente", nome: "Cesta de doces para presente", descricao: "Cesta montada com chocolates, balas e mimos. Preço combinado pelo WhatsApp conforme os itens escolhidos.", preco: null, categoria: "Presentes", imagem: "/produtos/presente.svg" },
];
