import type { NextRequest } from "next/server";
import { COOKIE, sessaoValida } from "@/lib/dados";
import { configPadrao, lerLoja, mudarStatus, novoIdLoja, salvarLoja } from "@/lib/loja-dados";
import { type Categoria, type ConfigLoja, type Cupom, type Pedido, type Produto, slugify, type StatusPedido } from "@/lib/loja-tipos";

const negado = () => Response.json({ erro: "Entre no painel da loja." }, { status: 401 });

export async function GET(request: NextRequest) {
  if (!(await sessaoValida(request.cookies.get(COOKIE)?.value))) return negado();
  return Response.json(await lerLoja(), { headers: { "Cache-Control": "no-store" } });
}

type Acao =
  | { acao: "salvar-produto"; produto: Produto }
  | { acao: "excluir-produtos"; ids: string[] }
  | { acao: "produtos-em-massa"; ids: string[]; mudar: Partial<Pick<Produto, "status" | "situacao" | "destaque">> & { categoria?: string; ajustePreco?: number } }
  | { acao: "duplicar-produto"; id: string }
  | { acao: "salvar-categoria"; categoria: Categoria }
  | { acao: "excluir-categoria"; id: string }
  | { acao: "salvar-tags"; tags: string[] }
  | { acao: "salvar-cupom"; cupom: Cupom }
  | { acao: "excluir-cupom"; id: string }
  | { acao: "status-pedido"; ids: string[]; status: StatusPedido }
  | { acao: "nota-pedido"; id: string; texto: string; paraCliente: boolean }
  | { acao: "salvar-pedido"; pedido: Pick<Pedido, "id" | "cliente" | "entrega" | "rastreio" | "observacao"> }
  | { acao: "excluir-pedidos"; ids: string[] }
  | { acao: "salvar-config"; config: ConfigLoja }
  | { acao: "restaurar-config"; parte: keyof ConfigLoja };

/** Todas as alterações do painel da loja passam por aqui. */
export async function POST(request: NextRequest) {
  if (!(await sessaoValida(request.cookies.get(COOKIE)?.value))) return negado();
  const b = (await request.json().catch(() => null)) as Acao | null;
  if (!b) return Response.json({ erro: "Pedido inválido." }, { status: 400 });
  const agora = new Date().toISOString();
  try {
    const { d, r } = await salvarLoja((d) => {
      switch (b.acao) {
        case "salvar-produto": {
          const p = { ...b.produto, alterado: agora };
          if (!p.nome?.trim()) throw new Error("Dê um nome ao produto.");
          p.slug = slugify(p.slug || p.nome);
          if (d.produtos.some((x) => x.slug === p.slug && x.id !== p.id)) p.slug = `${p.slug}-${novoIdLoja().slice(0, 4)}`;
          if (p.gerenciarEstoque && p.tipo !== "variavel") p.situacao = (p.estoque ?? 0) > d.config.produtos.estoqueEsgotado ? "em-estoque" : p.permitirEncomenda ? "encomenda" : "esgotado";
          for (const t of p.tags) if (!d.tags.includes(t)) d.tags.push(t);
          const i = d.produtos.findIndex((x) => x.id === p.id);
          if (i >= 0) {
            d.produtos[i] = { ...d.produtos[i], ...p };
            return p.id;
          }
          const id = novoIdLoja();
          d.produtos.unshift({ ...p, id, criado: agora, vendas: 0 });
          return id;
        }
        case "excluir-produtos":
          d.produtos = d.produtos.filter((p) => !b.ids.includes(p.id));
          return true;
        case "produtos-em-massa":
          for (const p of d.produtos.filter((x) => b.ids.includes(x.id))) {
            const { categoria, ajustePreco, ...resto } = b.mudar;
            Object.assign(p, resto);
            if (categoria && !p.categorias.includes(categoria)) p.categorias.push(categoria);
            if (ajustePreco && p.preco !== null) p.preco = Math.max(0, Math.round(p.preco * (1 + ajustePreco / 100)));
            p.alterado = agora;
          }
          return true;
        case "duplicar-produto": {
          const o = d.produtos.find((x) => x.id === b.id);
          if (!o) throw new Error("Produto não encontrado.");
          const c: Produto = { ...structuredClone(o), id: novoIdLoja(), nome: `${o.nome} (cópia)`, slug: `${o.slug}-copia-${novoIdLoja().slice(0, 4)}`, status: "rascunho", vendas: 0, criado: agora, alterado: agora };
          d.produtos.unshift(c);
          return c.id;
        }
        case "salvar-categoria": {
          const c = { ...b.categoria, slug: slugify(b.categoria.slug || b.categoria.nome) };
          if (!c.nome?.trim()) throw new Error("Dê um nome à categoria.");
          const i = d.categorias.findIndex((x) => x.id === c.id);
          if (i >= 0) d.categorias[i] = c;
          else d.categorias.push({ ...c, id: d.categorias.some((x) => x.id === c.slug) ? novoIdLoja() : c.slug });
          return true;
        }
        case "excluir-categoria":
          d.categorias = d.categorias.filter((c) => c.id !== b.id).map((c) => (c.pai === b.id ? { ...c, pai: null } : c));
          for (const p of d.produtos) p.categorias = p.categorias.filter((c) => c !== b.id);
          return true;
        case "salvar-tags":
          d.tags = [...new Set(b.tags.map((t) => t.trim()).filter(Boolean))];
          for (const p of d.produtos) p.tags = p.tags.filter((t) => d.tags.includes(t));
          return true;
        case "salvar-cupom": {
          const c = { ...b.cupom, codigo: b.cupom.codigo.trim().toUpperCase().replace(/\s+/g, "") };
          if (!c.codigo) throw new Error("Dê um código ao cupom.");
          if (d.cupons.some((x) => x.codigo === c.codigo && x.id !== c.id)) throw new Error("Já existe um cupom com este código.");
          const i = d.cupons.findIndex((x) => x.id === c.id);
          if (i >= 0) d.cupons[i] = { ...d.cupons[i], ...c };
          else d.cupons.unshift({ ...c, id: novoIdLoja(), usos: 0, usadoPor: [], criado: agora });
          return true;
        }
        case "excluir-cupom":
          d.cupons = d.cupons.filter((c) => c.id !== b.id);
          return true;
        case "status-pedido":
          for (const p of d.pedidos.filter((x) => b.ids.includes(x.id))) mudarStatus(d, p, b.status);
          return true;
        case "nota-pedido": {
          const p = d.pedidos.find((x) => x.id === b.id);
          if (!p || !b.texto.trim()) throw new Error("Escreva a nota.");
          p.notas.unshift({ id: novoIdLoja(), texto: b.texto.trim(), em: agora, paraCliente: b.paraCliente, autor: "loja" });
          return true;
        }
        case "salvar-pedido": {
          const p = d.pedidos.find((x) => x.id === b.pedido.id);
          if (!p) throw new Error("Pedido não encontrado.");
          const tinha = p.rastreio?.codigo;
          Object.assign(p, { cliente: b.pedido.cliente, entrega: b.pedido.entrega, rastreio: b.pedido.rastreio?.codigo ? b.pedido.rastreio : undefined, observacao: b.pedido.observacao, alterado: agora });
          if (p.rastreio?.codigo && p.rastreio.codigo !== tinha)
            p.notas.unshift({ id: novoIdLoja(), texto: `Código de rastreio: ${p.rastreio.codigo} (${p.rastreio.transportadora}).`, em: agora, paraCliente: true, autor: "loja" });
          return true;
        }
        case "excluir-pedidos":
          d.pedidos = d.pedidos.filter((p) => !b.ids.includes(p.id));
          return true;
        case "salvar-config":
          d.config = b.config;
          return true;
        case "restaurar-config":
          (d.config as Record<string, unknown>)[b.parte] = configPadrao()[b.parte];
          return true;
      }
    });
    return Response.json({ ok: true, r, dados: d });
  } catch (e) {
    return Response.json({ erro: e instanceof Error ? e.message : "Não foi possível salvar." }, { status: 400 });
  }
}
