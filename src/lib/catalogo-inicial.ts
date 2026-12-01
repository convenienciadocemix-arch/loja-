import { PRODUTOS_CONVENIENCIA } from "./catalogo-conveniencia";
import { PRODUTOS_FOFURA } from "./catalogo-fofura";
import { PRODUTOS_KELECK } from "./catalogo-keleck";
import { PRODUTOS_ROMANATO } from "./catalogo-romanato";
import { PRODUTOS_TORCIDA } from "./catalogo-torcida";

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
  /** Marca do fabricante, só quando conhecida (nome do produto ou linha do fabricante). */
  marca?: string;
};

/** As categorias da loja, na ordem do menu. */
export const CATEGORIAS = ["Sorvetes", "Doces", "Balas", "Bebidas", "Chocolates", "Salgadinhos", "Pastilhas", "Chicletes", "Mercearia"];

/** Categoria de origem de cada linha de produtos → categoria da loja. */
const PARA: Record<string, string> = {
  Açaí: "Sorvetes", Gelinho: "Sorvetes", Sorvetes: "Sorvetes",
  "Doces caseiros": "Doces", "Doce de leite": "Doces",
  "Balas e doces": "Balas",
  Bombons: "Chocolates", Chocolates: "Chocolates",
  Bebidas: "Bebidas",
  Fofura: "Salgadinhos", Torcida: "Salgadinhos", "Roma Lovers": "Salgadinhos", Salgadinhos: "Salgadinhos", "Snacks de trigo": "Salgadinhos",
  Batatas: "Salgadinhos", Pururucas: "Salgadinhos", "Snacks proteicos": "Salgadinhos", Amendoins: "Salgadinhos", "Castanhas e tortilhas": "Salgadinhos",
  Chicletes: "Chicletes", Pipocas: "Salgadinhos",
  Biscoitos: "Mercearia", Lámen: "Mercearia", Mercearia: "Mercearia", Balas: "Balas", Doces: "Doces", Pastilhas: "Pastilhas",
};
const categoriaDa = (p: Produto) => (p.slug.startsWith("mentos-") || p.slug.startsWith("pastilha-") ? "Pastilhas" : PARA[p.categoria] ?? "Mercearia");

const TODOS: Produto[] = [
  ...PRODUTOS_CONVENIENCIA,
  ...PRODUTOS_FOFURA.map((p) => ({ ...p, marca: "Fofura" })),
  ...PRODUTOS_TORCIDA.map((p) => ({ ...p, marca: "Torcida" })),
  ...PRODUTOS_ROMANATO.map((p) => ({ ...p, marca: "Romanato" })),
  ...PRODUTOS_KELECK.map((p) => ({ ...p, marca: "Keleck" })),
];

/** Marca pelo nome do produto (só marcas escritas no próprio nome; sem marca quando não dá para afirmar). */
const MARCAS: [RegExp, string][] = [
  [/coca-cola/i, "Coca-Cola"], [/pepsi/i, "Pepsi"], [/nestlé|chokito|prestígio|suflair|kitkat|charge|nescau/i, "Nestlé"],
  [/lacta/i, "Lacta"], [/garoto/i, "Garoto"], [/mentos/i, "Mentos"], [/trident/i, "Trident"], [/bubbaloo/i, "Bubbaloo"],
  [/halls/i, "Halls"], [/fruttare/i, "Kibon"], [/frooty/i, "Frooty"], [/split/i, "Split"], [/gibi|paçoquita/i, "Santa Helena"],
  [/7 belo/i, "Arcor"], [/pop kiss/i, "Florestal"], [/lampião/i, "Lampião"], [/ruffles/i, "Ruffles"], [/doritos/i, "Doritos"],
  [/nissin|cup noodles/i, "Nissin"], [/trento/i, "Trento"], [/piraquê/i, "Piraquê"], [/marilan/i, "Marilan"], [/treloso/i, "Treloso"],
  [/triunfo/i, "Triunfo"], [/pantera/i, "Pantera"], [/amavita/i, "Amavita"], [/mikão/i, "Mikão"], [/karintó/i, "Karintó"], [/yoki/i, "Yoki"],
];
const marcaDa = (p: Produto) => p.marca ?? MARCAS.find(([r]) => r.test(p.nome))?.[1];

/**
 * Versão das fotos no endereço (?v=): quando uma foto é trocada mantendo o mesmo nome de arquivo, aumente o número
 * para celulares e navegadores baixarem a nova (as imagens ficam em cache por 30 dias e no app instalado).
 */
export const VERSAO_FOTOS = 3;
const comVersao = (url: string) => (url.startsWith("/produtos/") && !url.includes("?") ? `${url}?v=${VERSAO_FOTOS}` : url);

export const PRODUTOS: Produto[] = TODOS.map((p) => ({ ...p, imagem: comVersao(p.imagem), categoria: categoriaDa(p), marca: marcaDa(p) }));

/**
 * SEO das categorias: título da página (aba do navegador e Google) e texto de abertura (descrição da categoria,
 * editável no painel). Escrito para quem procura a loja em Francisco Morato, sem repetir palavra-chave.
 */
export const SEO_CATEGORIAS: Record<string, { titulo: string; texto: string }> = {
  Sorvetes: { titulo: "Sorvetes, picolés e gelinho em Francisco Morato", texto: "Picolés de fruta, sorvete de massa vendido por quilo e gelinhos em vários sabores. Retire gelado na loja do Jardim São João, em Francisco Morato, ou peça pelo WhatsApp." },
  Doces: { titulo: "Doces e doces caseiros em Francisco Morato", texto: "Paçoquita, Gibi, pé de moleque, suspiro, maria mole e doce de leite: os doces de sempre, para comprar por unidade ou em pacote na Conveniência Doce Mix." },
  Balas: { titulo: "Balas e pirulitos em Francisco Morato", texto: "Balas Halls e pirulitos vendidos por unidade, para levar no bolso ou montar a mesa da festa. Retire na loja da Av. Jorge Amado, 475." },
  Bebidas: { titulo: "Bebidas e refrigerantes gelados em Francisco Morato", texto: "Coca-Cola, Pepsi e outras bebidas para acompanhar o lanche. Retire na loja no Jardim São João ou peça pelo WhatsApp." },
  Chocolates: { titulo: "Chocolates e caixas de bombom em Francisco Morato", texto: "Chocolates Nestlé, KitKat, Chokito, Prestígio, Suflair e caixas de bombom Nestlé, Lacta e Garoto para presentear ou comer na hora." },
  Salgadinhos: { titulo: "Salgadinhos, batatas e pipocas em Francisco Morato", texto: "Fofura, Torcida, Ruffles, Doritos, Roma Lovers, a linha completa Keleck e pipocas doces e salgadas, em vários sabores e tamanhos." },
  Pastilhas: { titulo: "Pastilhas Mentos e Garoto", texto: "Pastilhas Mentos e Garoto em rolo, nos sabores menta, hortelã, frutas e extra forte." },
  Chicletes: { titulo: "Chicletes Trident, Bubbaloo e Mentos", texto: "Chicletes Trident sem açúcar, Bubbaloo recheado por unidade e chicletes Mentos em vários sabores." },
  Mercearia: { titulo: "Mercearia: biscoitos, miojo e açaí em Francisco Morato", texto: "Bolachas recheadas, maizena, água e sal, wafers, miojo e copos de açaí para o dia a dia, na Conveniência Doce Mix do Jardim São João." },
};
