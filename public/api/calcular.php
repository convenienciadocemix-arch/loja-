<?php
/** POST /api/loja/calcular — conta o carrinho como o servidor vai cobrar (preços, cupom, frete e Pix). */
require __DIR__ . '/_base.php';
$b = corpo() ?? new stdClass();
responder(calcular(ler_loja(), linhas_do_corpo($b), [
    'cupom' => $b->cupom ?? null,
    'cep' => $b->cep ?? null,
    'freteId' => $b->freteId ?? null,
    'email' => $b->email ?? null,
    'pagamento' => $b->pagamento ?? null,
]));
