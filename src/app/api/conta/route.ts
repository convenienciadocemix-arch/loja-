import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  alternarDesejoCliente,
  atualizarCliente,
  autenticarCliente,
  cadastrarCliente,
  cadastroEstaCompleto,
  clienteDaSessao,
  COOKIE_CLIENTE,
  criarSessaoCliente,
  publico,
} from "@/lib/clientes";
import { lerLoja, vitrine } from "@/lib/loja-dados";
import { STATUS_PEDIDO } from "@/lib/loja-tipos";
import { oauthConfigurado } from "@/lib/oauth";

export const dynamic = "force-dynamic";

const cookieOpcoes = (expires: Date) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production" && !process.env.ALLOW_HTTP_COOKIE,
  path: "/",
  expires,
});

export async function GET() {
  const oauth = oauthConfigurado();
  const store = await cookies();
  const conta = await clienteDaSessao(store.get(COOKIE_CLIENTE)?.value);
  if (!conta) return NextResponse.json({ cliente: null, precisaCompletar: false, pedidos: [], desejos: [], oauth });

  const dados = await lerLoja();
  const v = vitrine(dados);
  const email = conta.email.toLowerCase();

  const pedidos = dados.pedidos
    .filter((p) => p.cliente.email.toLowerCase() === email)
    .map((p) => ({
      id: p.id,
      numero: p.numero,
      chave: p.chave,
      criado: p.criado,
      status: p.status,
      statusNome: STATUS_PEDIDO[p.status].nome,
      statusCor: STATUS_PEDIDO[p.status].cor,
      statusTexto: STATUS_PEDIDO[p.status].texto,
      total: p.total,
      temSobConsulta: p.temSobConsulta,
      itens: p.itens,
      frete: p.frete,
      pagamento: p.pagamento.nome,
      rastreio: p.rastreio,
    }));

  const desejos = v.produtos.filter((p) => conta.desejos.includes(p.id));

  return NextResponse.json({
    cliente: publico(conta),
    precisaCompletar: !cadastroEstaCompleto(conta),
    pedidos,
    desejos,
    oauth,
  });
}

export async function POST(req: Request) {
  try {
    const corpo = (await req.json()) as Record<string, unknown>;
    const acao = String(corpo.acao ?? "");

    if (acao === "sair") {
      const res = NextResponse.json({ ok: true });
      res.cookies.set(COOKIE_CLIENTE, "", { path: "/", maxAge: 0 });
      return res;
    }

    if (acao === "cadastrar") {
      const end = corpo.endereco as Record<string, unknown> | null | undefined;
      const endereco =
        end && typeof end === "object"
          ? {
              cep: String(end.cep ?? "").trim(),
              rua: String(end.rua ?? "").trim(),
              numero: String(end.numero ?? "").trim(),
              complemento: String(end.complemento ?? "").trim() || undefined,
              bairro: String(end.bairro ?? "").trim(),
              cidade: String(end.cidade ?? "").trim(),
              uf: String(end.uf ?? "").trim().toUpperCase().slice(0, 2),
            }
          : null;
      const conta = await cadastrarCliente({
        nome: String(corpo.nome ?? ""),
        email: String(corpo.email ?? ""),
        telefone: String(corpo.telefone ?? ""),
        cpf: corpo.cpf ? String(corpo.cpf) : undefined,
        senha: String(corpo.senha ?? ""),
        endereco: endereco && (endereco.cep || endereco.rua) ? endereco : null,
      });
      const sessao = await criarSessaoCliente(conta.id);
      const res = NextResponse.json({ ok: true, cliente: publico(conta), precisaCompletar: false });
      res.cookies.set(COOKIE_CLIENTE, sessao.valor, cookieOpcoes(new Date(sessao.ate)));
      return res;
    }

    if (acao === "entrar") {
      const conta = await autenticarCliente(String(corpo.email ?? ""), String(corpo.senha ?? ""));
      const sessao = await criarSessaoCliente(conta.id);
      const res = NextResponse.json({
        ok: true,
        cliente: publico(conta),
        precisaCompletar: !cadastroEstaCompleto(conta),
      });
      res.cookies.set(COOKIE_CLIENTE, sessao.valor, cookieOpcoes(new Date(sessao.ate)));
      return res;
    }

    const store = await cookies();
    const atual = await clienteDaSessao(store.get(COOKIE_CLIENTE)?.value);
    if (!atual) return NextResponse.json({ erro: "Entre na sua conta para continuar." }, { status: 401 });

    if (acao === "completar") {
      const atualizado = await atualizarCliente(atual.id, {
        nome: String(corpo.nome ?? ""),
        cpf: String(corpo.cpf ?? ""),
        email: String(corpo.email ?? ""),
        telefone: String(corpo.telefone ?? ""),
        completarCadastro: true,
      });
      return NextResponse.json({
        ok: true,
        cliente: publico(atualizado),
        precisaCompletar: !cadastroEstaCompleto(atualizado),
      });
    }

    if (acao === "atualizar") {
      const end = corpo.endereco as Record<string, unknown> | null | undefined;
      const endereco =
        end && typeof end === "object"
          ? {
              cep: String(end.cep ?? "").trim(),
              rua: String(end.rua ?? "").trim(),
              numero: String(end.numero ?? "").trim(),
              complemento: String(end.complemento ?? "").trim() || undefined,
              bairro: String(end.bairro ?? "").trim(),
              cidade: String(end.cidade ?? "").trim(),
              uf: String(end.uf ?? "").trim().toUpperCase().slice(0, 2),
            }
          : null;
      const atualizado = await atualizarCliente(atual.id, {
        nome: corpo.nome !== undefined ? String(corpo.nome) : undefined,
        email: corpo.email !== undefined ? String(corpo.email) : undefined,
        telefone: corpo.telefone !== undefined ? String(corpo.telefone) : undefined,
        cpf: corpo.cpf !== undefined ? String(corpo.cpf) : undefined,
        endereco: endereco && (endereco.cep || endereco.rua) ? endereco : null,
      });
      return NextResponse.json({
        ok: true,
        cliente: publico(atualizado),
        precisaCompletar: !cadastroEstaCompleto(atualizado),
      });
    }

    if (acao === "desejo") {
      const produtoId = String(corpo.produtoId ?? "").trim();
      if (!produtoId) return NextResponse.json({ erro: "Produto inválido." }, { status: 400 });
      const desejos = await alternarDesejoCliente(atual.id, produtoId);
      return NextResponse.json({ ok: true, desejos });
    }

    return NextResponse.json({ erro: "Ação inválida." }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ erro: e instanceof Error ? e.message : "Erro ao processar conta." }, { status: 400 });
  }
}
