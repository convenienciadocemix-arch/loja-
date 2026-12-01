<?php
/**
 * GET  /api/loja/admin/login — situação do acesso ao painel.
 * POST /api/loja/admin/login — entrar (o primeiro acesso define o e-mail e a senha do painel) ou sair.
 */
require __DIR__ . '/_base.php';

if (metodo() === 'GET') responder(['logado' => sessao_admin_valida(), 'senhaDefinida' => senha_definida()]);
if (metodo() !== 'POST') erro('Método não permitido.', 405);

$b = corpo() ?? new stdClass();
if (!empty($b->sair)) {
    definir_cookie(COOKIE_ADMIN, '', time() - 3600);
    responder(['ok' => true]);
}
$email = trim((string) ($b->email ?? ''));
$senha = (string) ($b->senha ?? '');
if ($email === '' || strlen($senha) < 8) erro('Digite o e-mail e a senha (mínimo 8 caracteres).');
if (!limite('login', 10, 600)) erro('Muitas tentativas. Espere 10 minutos.', 429);

$resumo = hash('sha256', strtolower($email));
$s = ler_senha();
$emailCerto = getenv('ADMIN_EMAIL') ? hash('sha256', strtolower(trim((string) getenv('ADMIN_EMAIL')))) : ($s->email ?? null);
$falhou = fn () => erro('E-mail ou senha incorretos.', 401);

if ($emailCerto && !hash_equals($emailCerto, $resumo)) $falhou();
if (!senha_definida()) {
    // Primeiro acesso: guarda o hash da senha, um segredo para as sessões e o resumo do e-mail
    gravar_json(arquivo_senha(), ['hash' => password_hash($senha, PASSWORD_DEFAULT), 'segredo' => novo_id(32), 'email' => $resumo]);
} elseif (getenv('ADMIN_SENHA')) {
    if (!hash_equals(hash('sha256', (string) getenv('ADMIN_SENHA')), hash('sha256', $senha))) $falhou();
} elseif (!$s || !password_verify($senha, (string) ($s->hash ?? ''))) {
    $falhou();
}

$ate = time() + 14 * 86400;
definir_cookie(COOKIE_ADMIN, $ate . '.' . hash_hmac('sha256', (string) $ate, segredo_admin()), $ate);
responder(['ok' => true]);
