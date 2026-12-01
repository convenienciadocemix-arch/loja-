<?php
/**
 * GET  /api/loja/admin/dados — todos os dados da loja (só com a sessão do painel).
 * POST /api/loja/admin/dados — todas as alterações do painel ({ acao: ... }).
 */
require __DIR__ . '/_base.php';
exigir_admin();

if (metodo() === 'GET') responder(ler_loja());
if (metodo() !== 'POST') erro('Método não permitido.', 405);

$b = corpo();
if (!is_object($b) || empty($b->acao)) erro('Pedido inválido.');
$agora = agora_iso();

/** Cópia profunda de um objeto (como structuredClone). */
function clonar($o)
{
    return json_decode(json_encode($o, JSON_OPCOES), false);
}

function juntar($a, $b)
{
    return (object) array_merge((array) $a, (array) $b);
}

$ids = fn () => array_map('strval', (array) ($b->ids ?? []));

try {
    [$d, $r] = salvar_loja(function ($d) use ($b, $agora, $ids) {
        switch ($b->acao) {
            case 'salvar-produto':
                $p = clonar($b->produto);
                $p->alterado = $agora;
                if (trim((string) ($p->nome ?? '')) === '') throw new RuntimeException('Dê um nome ao produto.');
                $p->slug = slugify((string) (($p->slug ?? '') ?: $p->nome));
                if (achar($d->produtos, fn ($x) => $x->slug === $p->slug && $x->id !== ($p->id ?? null))) $p->slug .= '-' . substr(novo_id(), 0, 4);
                if (!empty($p->gerenciarEstoque) && ($p->tipo ?? '') !== 'variavel') {
                    $p->situacao = (int) ($p->estoque ?? 0) > $d->config->produtos->estoqueEsgotado ? 'em-estoque' : (!empty($p->permitirEncomenda) ? 'encomenda' : 'esgotado');
                }
                foreach ($p->tags ?? [] as $t) if (!in_array($t, $d->tags, true)) $d->tags[] = $t;
                foreach ($d->produtos as $i => $x) {
                    if ($x->id === ($p->id ?? null)) {
                        $d->produtos[$i] = juntar($x, $p);
                        return $p->id;
                    }
                }
                $p->id = novo_id();
                $p->criado = $agora;
                $p->vendas = 0;
                array_unshift($d->produtos, $p);
                return $p->id;

            case 'excluir-produtos':
                $lista = $ids();
                $d->produtos = array_values(array_filter($d->produtos, fn ($p) => !in_array($p->id, $lista, true)));
                return true;

            case 'produtos-em-massa':
                $lista = $ids();
                $m = clonar($b->mudar ?? new stdClass());
                $categoria = $m->categoria ?? null;
                $ajuste = $m->ajustePreco ?? null;
                unset($m->categoria, $m->ajustePreco);
                foreach ($d->produtos as $p) {
                    if (!in_array($p->id, $lista, true)) continue;
                    foreach (get_object_vars($m) as $k => $v) $p->$k = $v;
                    if ($categoria && !in_array($categoria, $p->categorias, true)) $p->categorias[] = $categoria;
                    if ($ajuste && $p->preco !== null) $p->preco = max(0, (int) round($p->preco * (1 + $ajuste / 100)));
                    $p->alterado = $agora;
                }
                return true;

            case 'duplicar-produto':
                $o = achar($d->produtos, fn ($x) => $x->id === ($b->id ?? ''));
                if (!$o) throw new RuntimeException('Produto não encontrado.');
                $c = clonar($o);
                $c->id = novo_id();
                $c->nome = $o->nome . ' (cópia)';
                $c->slug = $o->slug . '-copia-' . substr(novo_id(), 0, 4);
                $c->status = 'rascunho';
                $c->vendas = 0;
                $c->criado = $agora;
                $c->alterado = $agora;
                array_unshift($d->produtos, $c);
                return $c->id;

            case 'salvar-categoria':
                $c = clonar($b->categoria);
                $c->slug = slugify((string) (($c->slug ?? '') ?: ($c->nome ?? '')));
                if (trim((string) ($c->nome ?? '')) === '') throw new RuntimeException('Dê um nome à categoria.');
                foreach ($d->categorias as $i => $x) {
                    if ($x->id === ($c->id ?? null)) {
                        $d->categorias[$i] = $c;
                        return true;
                    }
                }
                $c->id = achar($d->categorias, fn ($x) => $x->id === $c->slug) ? novo_id() : $c->slug;
                $d->categorias[] = $c;
                return true;

            case 'excluir-categoria':
                $id = (string) ($b->id ?? '');
                $d->categorias = array_values(array_filter($d->categorias, fn ($c) => $c->id !== $id));
                foreach ($d->categorias as $c) if (($c->pai ?? null) === $id) $c->pai = null;
                foreach ($d->produtos as $p) $p->categorias = array_values(array_filter($p->categorias, fn ($x) => $x !== $id));
                return true;

            case 'salvar-tags':
                $d->tags = array_values(array_unique(array_filter(array_map(fn ($t) => trim((string) $t), (array) ($b->tags ?? [])))));
                foreach ($d->produtos as $p) $p->tags = array_values(array_filter($p->tags ?? [], fn ($t) => in_array($t, $d->tags, true)));
                return true;

            case 'salvar-cupom':
                $c = clonar($b->cupom);
                $c->codigo = preg_replace('/\s+/', '', strtoupper(trim((string) ($c->codigo ?? ''))));
                if ($c->codigo === '') throw new RuntimeException('Dê um código ao cupom.');
                if (achar($d->cupons, fn ($x) => $x->codigo === $c->codigo && $x->id !== ($c->id ?? null))) throw new RuntimeException('Já existe um cupom com este código.');
                foreach ($d->cupons as $i => $x) {
                    if ($x->id === ($c->id ?? null)) {
                        $d->cupons[$i] = juntar($x, $c);
                        return true;
                    }
                }
                $c->id = novo_id();
                $c->usos = 0;
                $c->usadoPor = [];
                $c->criado = $agora;
                array_unshift($d->cupons, $c);
                return true;

            case 'excluir-cupom':
                $d->cupons = array_values(array_filter($d->cupons, fn ($c) => $c->id !== ($b->id ?? '')));
                return true;

            case 'status-pedido':
                $lista = $ids();
                foreach ($d->pedidos as $p) if (in_array($p->id, $lista, true)) mudar_status($d, $p, (string) $b->status);
                return true;

            case 'nota-pedido':
                $p = achar($d->pedidos, fn ($x) => $x->id === ($b->id ?? ''));
                $texto = trim((string) ($b->texto ?? ''));
                if (!$p || $texto === '') throw new RuntimeException('Escreva a nota.');
                array_unshift($p->notas, (object) ['id' => novo_id(), 'texto' => $texto, 'em' => $agora, 'paraCliente' => !empty($b->paraCliente), 'autor' => 'loja']);
                return true;

            case 'salvar-pedido':
                $n = $b->pedido ?? new stdClass();
                $p = achar($d->pedidos, fn ($x) => $x->id === ($n->id ?? ''));
                if (!$p) throw new RuntimeException('Pedido não encontrado.');
                $tinha = $p->rastreio->codigo ?? null;
                $p->cliente = $n->cliente ?? $p->cliente;
                $p->entrega = $n->entrega ?? null;
                if (!empty($n->rastreio->codigo)) $p->rastreio = $n->rastreio;
                else unset($p->rastreio);
                $p->observacao = $n->observacao ?? null;
                $p->alterado = $agora;
                if (!empty($p->rastreio->codigo) && $p->rastreio->codigo !== $tinha) {
                    array_unshift($p->notas, (object) ['id' => novo_id(), 'texto' => "Código de rastreio: {$p->rastreio->codigo} ({$p->rastreio->transportadora}).", 'em' => $agora, 'paraCliente' => true, 'autor' => 'loja']);
                }
                return true;

            case 'excluir-pedidos':
                $lista = $ids();
                $d->pedidos = array_values(array_filter($d->pedidos, fn ($p) => !in_array($p->id, $lista, true)));
                return true;

            case 'salvar-config':
                if (!is_object($b->config ?? null)) throw new RuntimeException('Configuração inválida.');
                $d->config = $b->config;
                return true;

            case 'restaurar-config':
                $parte = (string) ($b->parte ?? '');
                $padrao = config_padrao();
                if (!property_exists($padrao, $parte)) throw new RuntimeException('Parte desconhecida.');
                $d->config->$parte = $padrao->$parte;
                return true;

            case 'salvar-despesa':
                if (!isset($d->financeiro) || !is_object($d->financeiro)) $d->financeiro = (object) ['despesas' => [], 'equipe' => []];
                $x = clonar($b->despesa);
                if (trim((string) ($x->nome ?? '')) === '') throw new RuntimeException('Dê um nome à despesa.');
                if ((int) ($x->valor ?? 0) < 0) throw new RuntimeException('O valor não pode ser negativo.');
                $x->alterado = $agora;
                $x->reajustes = array_values((array) ($x->reajustes ?? []));
                foreach ($d->financeiro->despesas as $i => $ant) {
                    if ($ant->id === ($x->id ?? null)) {
                        $antes = (int) ($ant->valor ?? 0);
                        $novo = (int) ($x->valor ?? 0);
                        if ($antes !== $novo && $antes > 0) {
                            array_unshift($x->reajustes, (object) [
                                'em' => $agora,
                                'valorAnterior' => $antes,
                                'valorNovo' => $novo,
                                'motivo' => (string) ($b->motivoReajuste ?? ''),
                            ]);
                        }
                        $d->financeiro->despesas[$i] = juntar($ant, $x);
                        return $ant->id;
                    }
                }
                $x->id = novo_id();
                $x->criado = $agora;
                array_unshift($d->financeiro->despesas, $x);
                return $x->id;

            case 'excluir-despesa':
                if (!isset($d->financeiro)) return true;
                $d->financeiro->despesas = array_values(array_filter($d->financeiro->despesas ?? [], fn ($x) => $x->id !== ($b->id ?? '')));
                return true;

            case 'salvar-funcionario':
                if (!isset($d->financeiro) || !is_object($d->financeiro)) $d->financeiro = (object) ['despesas' => [], 'equipe' => []];
                $x = clonar($b->funcionario);
                if (trim((string) ($x->nome ?? '')) === '') throw new RuntimeException('Informe o nome do colaborador.');
                $x->alterado = $agora;
                $x->responsabilidades = array_values((array) ($x->responsabilidades ?? []));
                foreach ($d->financeiro->equipe as $i => $ant) {
                    if ($ant->id === ($x->id ?? null)) {
                        $d->financeiro->equipe[$i] = juntar($ant, $x);
                        return $ant->id;
                    }
                }
                $x->id = novo_id();
                $x->criado = $agora;
                // Status padrão: simulado (não gera despesa automática)
                if (empty($x->status)) $x->status = 'simulado';
                array_unshift($d->financeiro->equipe, $x);
                return $x->id;

            case 'excluir-funcionario':
                if (!isset($d->financeiro)) return true;
                $d->financeiro->equipe = array_values(array_filter($d->financeiro->equipe ?? [], fn ($x) => $x->id !== ($b->id ?? '')));
                return true;
        }
        throw new RuntimeException('Ação desconhecida.');
    });
} catch (RuntimeException $e) {
    erro($e->getMessage());
}
responder(['ok' => true, 'r' => $r, 'dados' => $d]);
