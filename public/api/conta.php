<?php
/**
 * GET  /api/conta — cliente logado, seus pedidos e a lista de desejos.
 * POST /api/conta — { acao: cadastrar | entrar | sair | completar | atualizar | desejo }.
 * (Login com Google/Microsoft não está disponível na versão PHP.)
 */
require __DIR__ . '/_base.php';

const COOKIE_CLIENTE = 'cc-loja-cliente';

function arquivo_clientes(): string
{
    return pasta_dados() . DIRECTORY_SEPARATOR . 'clientes.json';
}

function segredo_cliente(): string
{
    if (getenv('CLIENTE_SEGREDO')) return (string) getenv('CLIENTE_SEGREDO');
    $arq = pasta_dados() . DIRECTORY_SEPARATOR . 'clientes-segredo.txt';
    $s = is_file($arq) ? trim((string) file_get_contents($arq)) : '';
    if ($s === '') {
        $s = novo_id(32);
        file_put_contents($arq, $s);
    }
    return $s;
}

function ler_clientes(): array
{
    $l = ler_json(arquivo_clientes(), []);
    return is_array($l) ? $l : [];
}

function salvar_clientes(callable $mudar)
{
    return com_trava('clientes', function () use ($mudar) {
        $lista = ler_clientes();
        $r = $mudar($lista);
        gravar_json(arquivo_clientes(), $lista);
        return $r;
    });
}

function cliente_publico($c)
{
    $p = clone $c;
    unset($p->hash, $p->sal);
    return $p;
}

function cadastro_completo($c): bool
{
    if (($c->cadastroCompleto ?? null) === false) return false;
    if (empty($c->provedores)) return true;
    return strlen(trim($c->nome)) >= 3 && email_valido(trim($c->email)) && cpf_valido($c->cpf ?? '') && strlen(so_digitos($c->telefone ?? '')) >= 10;
}

function criar_sessao_cliente(string $id): void
{
    $ate = time() + 30 * 86400;
    $payload = "$id.$ate";
    definir_cookie(COOKIE_CLIENTE, $payload . '.' . hash_hmac('sha256', $payload, segredo_cliente()), $ate);
}

function cliente_da_sessao()
{
    $partes = explode('.', $_COOKIE[COOKIE_CLIENTE] ?? '');
    if (count($partes) !== 3) return null;
    [$id, $ate, $ass] = $partes;
    if ($id === '' || !ctype_digit($ate) || (int) $ate < time()) return null;
    if (!hash_equals(hash_hmac('sha256', "$id.$ate", segredo_cliente()), $ass)) return null;
    return achar(ler_clientes(), fn ($c) => $c->id === $id);
}

function endereco_do_corpo($e)
{
    if (!is_object($e)) return null;
    $r = [
        'cep' => trim((string) ($e->cep ?? '')),
        'rua' => trim((string) ($e->rua ?? '')),
        'numero' => trim((string) ($e->numero ?? '')),
        'bairro' => trim((string) ($e->bairro ?? '')),
        'cidade' => trim((string) ($e->cidade ?? '')),
        'uf' => substr(strtoupper(trim((string) ($e->uf ?? ''))), 0, 2),
    ];
    $comp = trim((string) ($e->complemento ?? ''));
    if ($comp !== '') $r['complemento'] = $comp;
    return ($r['cep'] !== '' || $r['rua'] !== '') ? (object) $r : null;
}

/** Ajusta dados da conta (mesmas regras da versão Node). */
function atualizar_cliente(string $id, array $dados)
{
    return salvar_clientes(function (array &$lista) use ($id, $dados) {
        $c = achar($lista, fn ($x) => $x->id === $id);
        if (!$c) throw new RuntimeException('Conta não encontrada.');
        if (array_key_exists('nome', $dados)) {
            $n = trim((string) $dados['nome']);
            if (strlen($n) < 3) throw new RuntimeException('Informe seu nome completo.');
            $c->nome = $n;
        }
        if (array_key_exists('email', $dados)) {
            $em = strtolower(trim((string) $dados['email']));
            if (!email_valido($em)) throw new RuntimeException('Informe um e-mail válido.');
            if ($em !== $c->email && achar($lista, fn ($x) => $x->id !== $id && $x->email === $em)) throw new RuntimeException('Este e-mail já está em uso por outra conta.');
            $c->email = $em;
        }
        if (array_key_exists('telefone', $dados)) $c->telefone = trim((string) $dados['telefone']);
        if (array_key_exists('cpf', $dados)) {
            $l = trim((string) $dados['cpf']);
            if ($l !== '' && !cpf_valido($l)) throw new RuntimeException('CPF inválido. Informe um CPF verdadeiro com 11 dígitos.');
            if ($l !== '') $c->cpf = $l;
            else unset($c->cpf);
        }
        if (array_key_exists('endereco', $dados)) $c->endereco = $dados['endereco'];
        $ok = strlen(trim($c->nome)) >= 3 && cpf_valido($c->cpf ?? '') && email_valido($c->email) && strlen(so_digitos($c->telefone ?? '')) >= 10;
        if (!empty($dados['completarCadastro'])) {
            if (strlen(trim($c->nome)) < 3) throw new RuntimeException('Informe seu nome completo.');
            if (!cpf_valido($c->cpf ?? '')) throw new RuntimeException('CPF inválido. Informe um CPF verdadeiro com 11 dígitos.');
            if (!email_valido($c->email)) throw new RuntimeException('Informe um e-mail válido.');
            if (strlen(so_digitos($c->telefone ?? '')) < 10) throw new RuntimeException('Informe seu celular / WhatsApp com DDD.');
            $c->cadastroCompleto = true;
        } elseif ($ok) {
            $c->cadastroCompleto = true;
        }
        $c->alterado = agora_iso();
        return $c;
    });
}

$oauth = ['google' => false, 'microsoft' => false];

if (metodo() === 'GET') {
    $conta = cliente_da_sessao();
    if (!$conta) responder(['cliente' => null, 'precisaCompletar' => false, 'pedidos' => [], 'desejos' => [], 'oauth' => $oauth]);
    $d = ler_loja();
    $email = strtolower($conta->email);
    $pedidos = [];
    foreach ($d->pedidos as $p) {
        if (strtolower($p->cliente->email) !== $email) continue;
        $st = status_pedido($p->status);
        $pedidos[] = ['id' => $p->id, 'numero' => $p->numero, 'chave' => $p->chave, 'criado' => $p->criado, 'status' => $p->status, 'statusNome' => $st->nome, 'statusCor' => $st->cor, 'statusTexto' => $st->texto, 'total' => $p->total, 'temSobConsulta' => $p->temSobConsulta, 'itens' => $p->itens, 'frete' => $p->frete, 'pagamento' => $p->pagamento->nome, 'rastreio' => $p->rastreio ?? null];
    }
    $desejos = array_values(array_filter(vitrine($d)['produtos'], fn ($p) => in_array($p['id'], $conta->desejos ?? [], true)));
    responder(['cliente' => cliente_publico($conta), 'precisaCompletar' => !cadastro_completo($conta), 'pedidos' => $pedidos, 'desejos' => $desejos, 'oauth' => $oauth]);
}

if (metodo() !== 'POST') erro('Método não permitido.', 405);
$b = corpo() ?? new stdClass();
$acao = (string) ($b->acao ?? '');

try {
    if ($acao === 'sair') {
        definir_cookie(COOKIE_CLIENTE, '', time() - 3600);
        responder(['ok' => true]);
    }

    if ($acao === 'cadastrar') {
        if (!limite('cadastro', 10, 3600)) erro('Muitas tentativas. Tente mais tarde.', 429);
        $nome = trim((string) ($b->nome ?? ''));
        $email = strtolower(trim((string) ($b->email ?? '')));
        $cpf = trim((string) ($b->cpf ?? ''));
        $senha = (string) ($b->senha ?? '');
        $end = endereco_do_corpo($b->endereco ?? null);
        if (strlen($nome) < 2) throw new RuntimeException('Informe seu nome completo.');
        if (!email_valido($email)) throw new RuntimeException('Informe um e-mail válido.');
        if ($cpf === '' || !cpf_valido($cpf)) throw new RuntimeException('CPF inválido. Informe um CPF verdadeiro com 11 dígitos.');
        if (strlen($senha) < 6) throw new RuntimeException('A senha precisa ter pelo menos 6 caracteres.');
        if ($end && $end->cep !== '' && strlen(so_digitos($end->cep)) !== 8) throw new RuntimeException('Informe um CEP válido com 8 dígitos.');
        $conta = salvar_clientes(function (array &$lista) use ($nome, $email, $cpf, $senha, $end, $b) {
            if (achar($lista, fn ($c) => $c->email === $email)) throw new RuntimeException('Já existe uma conta cadastrada com este e-mail.');
            $agora = agora_iso();
            $novo = (object) ['id' => novo_id(8), 'nome' => $nome, 'email' => $email, 'telefone' => trim((string) ($b->telefone ?? '')), 'cpf' => $cpf, 'endereco' => $end, 'cadastroCompleto' => true, 'desejos' => [], 'sal' => '', 'hash' => password_hash($senha, PASSWORD_DEFAULT), 'criado' => $agora, 'alterado' => $agora];
            array_unshift($lista, $novo);
            return $novo;
        });
        criar_sessao_cliente($conta->id);
        responder(['ok' => true, 'cliente' => cliente_publico($conta), 'precisaCompletar' => false]);
    }

    if ($acao === 'entrar') {
        if (!limite('entrar', 10, 600)) erro('Muitas tentativas. Espere 10 minutos.', 429);
        $email = strtolower(trim((string) ($b->email ?? '')));
        $conta = achar(ler_clientes(), fn ($c) => $c->email === $email);
        if (!$conta || empty($conta->hash) || !password_verify((string) ($b->senha ?? ''), $conta->hash)) throw new RuntimeException('E-mail ou senha incorretos.');
        criar_sessao_cliente($conta->id);
        responder(['ok' => true, 'cliente' => cliente_publico($conta), 'precisaCompletar' => !cadastro_completo($conta)]);
    }

    $atual = cliente_da_sessao();
    if (!$atual) erro('Entre na sua conta para continuar.', 401);

    if ($acao === 'completar') {
        $c = atualizar_cliente($atual->id, ['nome' => (string) ($b->nome ?? ''), 'cpf' => (string) ($b->cpf ?? ''), 'email' => (string) ($b->email ?? ''), 'telefone' => (string) ($b->telefone ?? ''), 'completarCadastro' => true]);
        responder(['ok' => true, 'cliente' => cliente_publico($c), 'precisaCompletar' => !cadastro_completo($c)]);
    }

    if ($acao === 'atualizar') {
        $dados = ['endereco' => endereco_do_corpo($b->endereco ?? null)];
        foreach (['nome', 'email', 'telefone', 'cpf'] as $k) if (property_exists($b, $k)) $dados[$k] = (string) $b->$k;
        $c = atualizar_cliente($atual->id, $dados);
        responder(['ok' => true, 'cliente' => cliente_publico($c), 'precisaCompletar' => !cadastro_completo($c)]);
    }

    if ($acao === 'desejo') {
        $pid = trim((string) ($b->produtoId ?? ''));
        if ($pid === '') erro('Produto inválido.');
        $desejos = salvar_clientes(function (array &$lista) use ($atual, $pid) {
            $c = achar($lista, fn ($x) => $x->id === $atual->id);
            if (!$c) throw new RuntimeException('Conta não encontrada.');
            $tem = in_array($pid, $c->desejos ?? [], true);
            $c->desejos = $tem ? array_values(array_filter($c->desejos, fn ($x) => $x !== $pid)) : array_merge([$pid], $c->desejos ?? []);
            $c->alterado = agora_iso();
            return $c->desejos;
        });
        responder(['ok' => true, 'desejos' => $desejos]);
    }

    erro('Ação inválida.');
} catch (RuntimeException $e) {
    erro($e->getMessage());
}
