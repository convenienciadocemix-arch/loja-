<?php
/**
 * POST /api/loja/pedido — finalizar a compra (preços conferidos no servidor).
 * GET  /api/loja/pedido?n=&chave= — acompanhar o pedido com o número e a chave que o cliente recebeu.
 */
require __DIR__ . '/_base.php';

function como_pagar($p): array
{
    $cfg = ler_loja()->config;
    $pg = $cfg->pagamentos;
    $linhas = [];
    foreach ($p->itens as $i) {
        $linhas[] = '• ' . $i->qtd . 'x ' . $i->nome . (!empty($i->detalhe) ? " ({$i->detalhe})" : '') . ': ' . ($i->preco === null ? 'sob consulta' : brl($i->preco * $i->qtd));
    }
    $texto = implode("\n\n", [
        "Olá! Fiz o pedido #{$p->numero} na {$cfg->geral->nome}.",
        implode("\n", $linhas),
        'Total: ' . brl($p->total) . (!empty($p->temSobConsulta) ? ' (mais os itens sob consulta)' : ''),
        'Pagamento: ' . $p->pagamento->nome,
        'Nome: ' . $p->cliente->nome,
    ]);
    $r = ['whatsapp' => 'https://wa.me/' . so_digitos($cfg->geral->whatsapp) . '?text=' . rawurlencode($texto)];
    $chave = pix_chave_ativa($cfg);
    if ($p->pagamento->metodo === 'pix' && $chave !== '' && $p->total > 0) {
        $r['pix'] = [
            'codigo' => pix_copia_e_cola($chave, (string) $pg->pix->recebedor, (string) $pg->pix->cidade, (int) $p->total, 'PED' . $p->numero),
            'qr' => null,
            'chave' => $chave,
            'recebedor' => $pg->pix->recebedor,
            'instrucoes' => $pg->pix->instrucoes,
        ];
    }
    if ($p->pagamento->metodo === 'transferencia') $r['transferencia'] = ['dados' => $pg->transferencia->dados, 'instrucoes' => $pg->transferencia->instrucoes];
    if ($p->pagamento->metodo === 'cartao') $r['cartao'] = ['link' => $pg->linkCartao->link, 'instrucoes' => $pg->linkCartao->instrucoes];
    $metodo = (string) ($p->pagamento->metodo ?? '');
    if (str_starts_with($metodo, 'gw-')) {
        $gid = substr($metodo, 3);
        $g = $pg->gateways->$gid ?? null;
        $cartao = link_pagamento_gateway($gid, $g, $p);
        if ($cartao) {
            if (!empty($cartao['link'])) $r['cartao'] = ['link' => $cartao['link'], 'instrucoes' => $cartao['instrucoes']];
            elseif (!empty($cartao['instrucoes'])) $r['gatewayAviso'] = $cartao['instrucoes'];
        }
    }
    return $r;
}

function pedido_publico($p): array
{
    $st = status_pedido($p->status);
    return [
        'numero' => $p->numero,
        'chave' => $p->chave,
        'criado' => $p->criado,
        'status' => $p->status,
        'statusNome' => $st->nome,
        'statusTexto' => $st->texto,
        'itens' => $p->itens,
        'subtotal' => $p->subtotal,
        'desconto' => $p->desconto,
        'frete' => $p->frete,
        'total' => $p->total,
        'temSobConsulta' => $p->temSobConsulta,
        'pagamento' => $p->pagamento->nome,
        'metodo' => $p->pagamento->metodo,
        'rastreio' => $p->rastreio ?? null,
        'notas' => array_values(array_map(fn ($n) => ['texto' => $n->texto, 'em' => $n->em], array_filter($p->notas, fn ($n) => !empty($n->paraCliente)))),
    ];
}

if (metodo() === 'GET') {
    $n = (int) ($_GET['n'] ?? 0);
    $chave = (string) ($_GET['chave'] ?? '');
    $p = achar(ler_loja()->pedidos, fn ($x) => $x->numero === $n && hash_equals((string) $x->chave, $chave));
    if (!$p) erro('Pedido não encontrado.', 404);
    responder(['pedido' => pedido_publico($p)] + (in_array($p->status, ['pendente', 'aguardando'], true) ? como_pagar($p) : []));
}

if (metodo() !== 'POST') erro('Método não permitido.', 405);
if (!limite('pedido', 8, 600)) erro('Muitos pedidos seguidos. Espere alguns minutos ou fale pelo WhatsApp.', 429);

$b = corpo();
$cli = $b->cliente ?? null;
if (!$cli || trim((string) ($cli->nome ?? '')) === '' || !preg_match('/^\S+@\S+\.\S+$/', (string) ($cli->email ?? ''))) erro('Informe nome e e-mail válidos.');
$cfg = ler_loja()->config;
if (!empty($cfg->contas->exigirTelefone) && strlen(so_digitos($cli->telefone ?? '')) < 10) erro('Informe um telefone com DDD.');
if (!empty($cfg->contas->exigirCpf) && strlen(so_digitos($cli->cpf ?? '')) !== 11) erro('Informe o CPF.');
$e = $b->entrega ?? null;
if ($e) {
    if (strlen(so_digitos($e->cep ?? '')) !== 8 || trim((string) ($e->rua ?? '')) === '' || trim((string) ($e->numero ?? '')) === '' || trim((string) ($e->cidade ?? '')) === '' || trim((string) ($e->uf ?? '')) === '') erro('Complete o endereço de entrega.');
}

try {
    [, $pedido] = salvar_loja(function ($d) use ($b, $cli, $e) {
        $cfg = $d->config;
        if (empty($cfg->geral->lojaAberta)) throw new RuntimeException('A loja está fechada no momento.');
        $cpf = trim((string) ($cli->cpf ?? ''));
        if ((!empty($cfg->contas->exigirCpf) || $cpf !== '') && !cpf_valido($cpf)) throw new RuntimeException('CPF inválido. Informe um CPF verdadeiro com 11 dígitos.');
        $pg = achar(vitrine($d)['config']['pagamentos'], fn ($x) => $x['id'] === ($b->pagamento ?? ''));
        if (!$pg) throw new RuntimeException('Escolha uma forma de pagamento.');
        $c = calcular($d, linhas_do_corpo($b), ['cupom' => $b->cupom ?? null, 'cep' => $e->cep ?? null, 'freteId' => $b->freteId ?? null, 'email' => $cli->email, 'pagamento' => $b->pagamento]);
        $itens = array_values(array_filter($c['itens'], fn ($i) => $i['qtd'] > 0 && ($i['erro'] ?? '') !== 'Esgotado'));
        if (!$itens) throw new RuntimeException('O carrinho está vazio ou os produtos esgotaram.');
        if (!empty($b->cupom) && !empty($c['erroCupom'])) throw new RuntimeException($c['erroCupom']);
        $ehRetirada = $c['frete'] && in_array($c['frete']['metodo'], ids_retirada($cfg), true);
        if (!empty($cfg->frete->exigirEndereco) && !$e && !$ehRetirada) throw new RuntimeException('Informe o endereço de entrega ou escolha retirar na loja.');
        if ($e && !empty($c['erro']) && !$ehRetirada) throw new RuntimeException($c['erro']);
        if (!empty($pg['soRetirada']) && $c['frete'] && !preg_match('/retirad/i', $c['frete']['nome']) && $c['frete']['valor'] > 0) throw new RuntimeException('Pagar na retirada vale só para retirada na loja.');

        $agora = agora_iso();
        $numero = (int) $cfg->avancado->proximoNumero;
        foreach ($d->pedidos as $x) $numero = max($numero, (int) $x->numero + 1);
        $cfg->avancado->proximoNumero = $numero + 1;
        $cliente = ['nome' => trim((string) $cli->nome), 'email' => strtolower(trim((string) $cli->email)), 'telefone' => trim((string) ($cli->telefone ?? ''))];
        if ($cpf !== '') $cliente['cpf'] = $cpf;
        $pedido = [
            'id' => novo_id(),
            'numero' => $numero,
            'chave' => rtrim(strtr(base64_encode(random_bytes(9)), '+/', '-_'), '='),
            'criado' => $agora,
            'alterado' => $agora,
            'status' => in_array($b->pagamento, ['whatsapp', 'entrega'], true) ? 'aguardando' : 'pendente',
            'cliente' => $cliente,
            'entrega' => $e,
            'itens' => array_map(function ($i) { unset($i['erro']); return $i; }, $itens),
            'subtotal' => $c['subtotal'],
            'desconto' => $c['desconto'],
            'cupons' => $c['cuponsAplicados'],
            'frete' => $c['frete'],
            'total' => $c['total'],
            'temSobConsulta' => $c['temSobConsulta'],
            'pagamento' => ['metodo' => $pg['id'], 'nome' => $pg['titulo']],
            'notas' => [['id' => novo_id(), 'texto' => 'Pedido feito na loja virtual.', 'em' => $agora, 'paraCliente' => false, 'autor' => 'sistema']],
            'estoqueBaixado' => false,
        ];
        $obs = trim((string) ($b->observacao ?? ''));
        if ($obs !== '') $pedido['observacao'] = $obs;
        $pedido = json_decode(json_encode($pedido, JSON_OPCOES), false); // vira objeto, como os demais
        baixar_estoque($d, $pedido, -1);
        foreach ($c['cuponsAplicados'] as $codigo) {
            $cp = achar($d->cupons, fn ($x) => $x->codigo === $codigo);
            if ($cp) {
                $cp->usos = (int) $cp->usos + 1;
                $cp->usadoPor[] = $pedido->cliente->email;
            }
        }
        array_unshift($d->pedidos, $pedido);
        return $pedido;
    });
} catch (RuntimeException $ex) {
    erro($ex->getMessage());
}
responder(['pedido' => pedido_publico($pedido)] + como_pagar($pedido));
