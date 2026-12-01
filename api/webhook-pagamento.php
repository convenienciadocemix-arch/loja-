<?php
/**
 * Webhooks de gateways (Mercado Pago e similares).
 * Marca o pedido como processando quando o pagamento é aprovado.
 */
require __DIR__ . '/_base.php';

$gw = (string) ($_GET['gw'] ?? 'mercado-pago');
$b = corpo();

if ($gw === 'mercado-pago') {
    $tipo = (string) ($_GET['type'] ?? ($b->type ?? ''));
    $dataId = (string) ($_GET['data_id'] ?? ($b->data->id ?? ''));
    if ($tipo === '' && isset($b->action)) $tipo = (string) $b->action;
    // Mercado Pago manda topic/id em query às vezes
    if ($dataId === '' && isset($_GET['id'])) $dataId = (string) $_GET['id'];
    if ($tipo === '' && isset($_GET['topic'])) $tipo = (string) $_GET['topic'];

    $cfg = ler_loja()->config;
    $token = trim((string) ($cfg->pagamentos->gateways->{'mercado-pago'}->accessToken ?? ''));
    if ($token === '') responder(['ok' => true, 'ignorado' => 'sem token']);

    $pagamentoId = $dataId;
    if (str_contains($tipo, 'merchant_order') || $tipo === 'topic_merchant_order_after_payment') {
        $r = http_json('GET', 'https://api.mercadopago.com/merchant_orders/' . rawurlencode($dataId), ['Authorization: Bearer ' . $token]);
        $pagamentoId = (string) ($r['json']['payments'][0]['id'] ?? '');
        $ref = (string) ($r['json']['external_reference'] ?? '');
    } else {
        $r = http_json('GET', 'https://api.mercadopago.com/v1/payments/' . rawurlencode($pagamentoId), ['Authorization: Bearer ' . $token]);
        $ref = (string) ($r['json']['external_reference'] ?? '');
        $status = (string) ($r['json']['status'] ?? '');
        if ($status !== 'approved') responder(['ok' => true, 'status' => $status]);
    }

    if ($ref === '' && !empty($r['json']['external_reference'])) $ref = (string) $r['json']['external_reference'];
    if ($ref === '') responder(['ok' => true, 'ignorado' => 'sem referência']);

    salvar_loja(function ($d) use ($ref, $pagamentoId) {
        $p = achar($d->pedidos, fn ($x) => (string) $x->numero === (string) $ref);
        if (!$p) return null;
        if (in_array($p->status, ['processando', 'enviado', 'concluido'], true)) return $p->id;
        $p->status = 'processando';
        $p->alterado = agora_iso();
        $p->pagamento->pagoEm = agora_iso();
        $p->pagamento->transacao = (string) $pagamentoId;
        $p->notas[] = (object) [
            'id' => novo_id(),
            'texto' => 'Pagamento aprovado via Mercado Pago (webhook).',
            'em' => agora_iso(),
            'paraCliente' => true,
            'autor' => 'sistema',
        ];
        return $p->id;
    });
    responder(['ok' => true]);
}

responder(['ok' => true, 'ignorado' => 'gateway']);
