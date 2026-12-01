<?php
/**
 * POST /api/newsletter — cadastro de e-mail do rodapé. Guarda o e-mail e libera o cupom de boas-vindas
 * (10%, uma vez por cliente) só para esse e-mail.
 */
require __DIR__ . '/_base.php';
if (metodo() !== 'POST') erro('Método não permitido.', 405);
if (!limite('newsletter', 8, 600)) erro('Muitas tentativas. Espere alguns minutos.', 429);

$b = corpo() ?? new stdClass();
if (!empty($b->site)) responder(['ok' => true, 'cupom' => null]); // campo-isca para robôs
$email = strtolower(trim((string) ($b->email ?? '')));
if (strlen($email) > 160 || !preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/', $email)) erro('Digite um e-mail válido.');

[, $r] = salvar_loja(function ($d) use ($email) {
    $ja = (bool) achar($d->inscritos, fn ($i) => $i->email === $email);
    if (!$ja && count($d->inscritos) < 50000) $d->inscritos[] = (object) ['email' => $email, 'em' => agora_iso()];
    $c = achar($d->cupons, fn ($x) => strtoupper($x->codigo) === 'BEMVINDO10');
    if (!$c) {
        $c = (object) [
            'id' => novo_id(), 'codigo' => 'BEMVINDO10',
            'descricao' => 'Boas-vindas: 10% para quem se cadastra no rodapé da loja (válido só para os e-mails cadastrados).',
            'tipo' => 'percentual', 'valor' => 10, 'freteGratis' => false, 'minimo' => null, 'maximo' => null, 'usoIndividual' => true, 'excluirPromocao' => false,
            'produtos' => [], 'excluirProdutos' => [], 'categorias' => [], 'excluirCategorias' => [], 'emails' => [],
            'limiteUso' => null, 'limitePorCliente' => 1, 'limiteItens' => null, 'usos' => 0, 'usadoPor' => [], 'ativo' => true, 'criado' => agora_iso(),
        ];
        $d->cupons[] = $c;
    }
    if (!in_array($email, $c->emails, true)) $c->emails[] = $email;
    return ['jaInscrito' => $ja, 'cupom' => !empty($c->ativo) ? $c->codigo : null];
});
responder(['ok' => true] + $r);
