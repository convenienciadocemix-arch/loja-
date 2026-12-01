<?php
/** POST /api/loja/pix — código Pix copia e cola com o valor exato do carrinho (o QR Code é desenhado no navegador). */
require __DIR__ . '/_base.php';
$b = corpo() ?? new stdClass();
$d = ler_loja();
$cfg = $d->config;
$chave = pix_chave_ativa($cfg);
if (empty($cfg->pagamentos->pix->ativo) || $chave === '') erro('Pagamento via Pix não está disponível no momento.');
$c = calcular($d, linhas_do_corpo($b), ['cupom' => $b->cupom ?? null, 'cep' => $b->cep ?? null, 'freteId' => $b->freteId ?? null, 'email' => $b->email ?? null, 'pagamento' => 'pix']);
if ($c['total'] <= 0) erro('Adicione itens ao carrinho antes de gerar o Pix.');
$codigo = pix_copia_e_cola($chave, (string) $cfg->pagamentos->pix->recebedor, (string) $cfg->pagamentos->pix->cidade, $c['total'], 'LOJA' . strtoupper(novo_id(4)));
responder(['codigo' => $codigo, 'qr' => null, 'valor' => $c['total'], 'desconto' => $c['desconto'], 'chave' => $chave, 'recebedor' => $cfg->pagamentos->pix->recebedor, 'instrucoes' => $cfg->pagamentos->pix->instrucoes]);
