<?php
/** GET /api/loja — catálogo público, opções da finalização e a marca (o que o painel publicou). */
require __DIR__ . '/_base.php';
responder(vitrine(ler_loja()));
