<?php
/** GET /api/loja — catálogo público, opções da finalização e a marca (o que o painel publicou). */
require __DIR__ . '/_base.php';
// Peso e unidade sempre juntos ("70 g", "2 litros"): troca o espaço comum por espaço sem quebra
$json = json_encode(vitrine(ler_loja()), JSON_OPCOES);
$json = preg_replace('/(\d)\s+(kg|g|mg|ml|mL|l|L|litros?|un|unid)(?![\p{L}\d])/u', "$1\u{00A0}$2", $json);
// "R$ 3,50" sempre junto
$json = preg_replace('/R\$\s+(\d)/u', "R\$\u{00A0}$1", $json);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
echo $json;
