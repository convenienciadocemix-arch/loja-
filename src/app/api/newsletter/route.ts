import type { NextRequest } from "next/server";
import { novoIdLoja, salvarLoja } from "@/lib/loja-dados";
import type { Cupom } from "@/lib/loja-tipos";

const CUPOM_BOAS_VINDAS = "BEMVINDO10";
const MAX_INSCRITOS = 50_000;
const pedidos = new Map<string, { n: number; ate: number }>();

/**
 * Cadastro de e-mail do rodapé. Guarda o e-mail e libera o cupom de boas-vindas (10%, uma vez por cliente)
 * só para esse e-mail. Se a equipe desativar o cupom no painel, o cadastro continua, mas sem cupom.
 */
export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "?";
  const agora = Date.now();
  const p = pedidos.get(ip);
  const n = p && p.ate > agora ? p.n + 1 : 1;
  pedidos.set(ip, { n, ate: p && p.ate > agora ? p.ate : agora + 10 * 60_000 });
  if (n > 8) return Response.json({ erro: "Muitas tentativas. Espere alguns minutos." }, { status: 429 });

  const corpo = (await request.json().catch(() => ({}))) as { email?: string; site?: string };
  if (corpo.site) return Response.json({ ok: true, cupom: null });
  const email = String(corpo.email ?? "").trim().toLowerCase();
  if (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return Response.json({ erro: "Digite um e-mail válido." }, { status: 400 });
  }

  const { r } = await salvarLoja((d) => {
    const lista = (d.inscritos ??= []);
    const jaInscrito = lista.some((i) => i.email === email);
    if (!jaInscrito && lista.length < MAX_INSCRITOS) lista.push({ email, em: new Date().toISOString() });

    let c = d.cupons.find((x) => x.codigo.toUpperCase() === CUPOM_BOAS_VINDAS);
    if (!c) {
      c = {
        id: novoIdLoja(),
        codigo: CUPOM_BOAS_VINDAS,
        descricao: "Boas-vindas: 10% para quem se cadastra no rodapé da loja (válido só para os e-mails cadastrados).",
        tipo: "percentual",
        valor: 10,
        freteGratis: false,
        minimo: null,
        maximo: null,
        usoIndividual: true,
        excluirPromocao: false,
        produtos: [],
        excluirProdutos: [],
        categorias: [],
        excluirCategorias: [],
        emails: [],
        limiteUso: null,
        limitePorCliente: 1,
        limiteItens: null,
        usos: 0,
        usadoPor: [],
        ativo: true,
        criado: new Date().toISOString(),
      } satisfies Cupom;
      d.cupons.push(c);
    }
    if (!c.emails.includes(email)) c.emails.push(email);
    return { jaInscrito, cupom: c.ativo ? c.codigo : null };
  });

  return Response.json({ ok: true, ...r });
}
