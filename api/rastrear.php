<?php
/** GET /api/rastrear?codigo= — encontra o pedido da loja (pelo número ou código de rastreio); a transportadora é identificada no navegador. */
require __DIR__ . '/_base.php';
$entrada = trim((string) ($_GET['codigo'] ?? ''));
if (strlen($entrada) < 4) erro('Digite um código de rastreio ou o número do pedido.');
$limpa = fn (string $s) => preg_replace('/[\s-]+/', '', strtoupper(trim($s)));
$codigo = ltrim($limpa($entrada), '#');
$numero = preg_match('/^\d{4,6}$/', $codigo) ? (int) $codigo : null;
$p = achar(ler_loja()->pedidos, fn ($x) => ($numero !== null && $x->numero === $numero) || (!empty($x->rastreio->codigo) && $limpa($x->rastreio->codigo) === $codigo));
if (!$p) responder(new stdClass());
$st = status_pedido($p->status);
$qtd = 0;
foreach ($p->itens as $i) $qtd += $i->qtd;
$pedido = ['numero' => $p->numero, 'criado' => $p->criado, 'status' => $p->status, 'statusNome' => $st->nome, 'statusCor' => $st->cor, 'statusTexto' => $st->texto, 'itensQtd' => $qtd];
if (!empty($p->frete->nome)) $pedido['freteNome'] = $p->frete->nome;
if (!empty($p->rastreio)) $pedido['rastreio'] = $p->rastreio;
$pedido['notas'] = array_values(array_map(fn ($n) => ['texto' => $n->texto, 'em' => $n->em], array_filter($p->notas, fn ($n) => !empty($n->paraCliente))));
responder(['pedido' => $pedido]);
