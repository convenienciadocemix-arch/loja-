<?php
/**
 * Núcleo da API da loja em PHP (hospedagem compartilhada / Hostinger).
 * Mesmas regras da versão em Node: dados em JSON, sessão do painel, preços, cupom, frete e pedidos.
 *
 * Dados (produtos, pedidos, clientes, senha e fotos enviadas) ficam FORA da pasta pública quando possível:
 *   1. variável de ambiente DADOS_DIR;
 *   2. <pasta acima do public_html>/loja-dados  (Hostinger: /home/<usuario>/domains/<site>/loja-dados);
 *   3. public_html/loja-dados (protegida por .htaccess).
 * Enquanto não existe loja.json, valem os dados padrão gravados no build (/loja-inicial.json).
 */

declare(strict_types=1);

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_base.php') {
    http_response_code(404);
    exit;
}

ini_set('display_errors', '0');
error_reporting(E_ALL);

const JSON_OPCOES = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION;
const DESCONTO_COMPRA_MINIMO = 20000; // R$ 200,00
const DESCONTO_COMPRA_PCT = 10;
const DESCONTO_PIX_PADRAO = 5;

/* ---------------- respostas ---------------- */

function responder($dados, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($dados, JSON_OPCOES);
    exit;
}

function erro(string $msg, int $status = 400): void
{
    responder(['erro' => $msg], $status);
}

/** Corpo JSON da requisição como objetos (stdClass), para preservar {} e [] como no JavaScript. */
function corpo()
{
    $t = file_get_contents('php://input');
    if ($t === false || $t === '') return null;
    $j = json_decode($t, false);
    return $j === null ? null : $j;
}

function metodo(): string
{
    return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
}

function ip(): string
{
    return $_SERVER['REMOTE_ADDR'] ?? '?';
}

function https(): bool
{
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https') || (($_SERVER['SERVER_PORT'] ?? '') == '443');
}

function definir_cookie(string $nome, string $valor, int $expira): void
{
    setcookie($nome, $valor, ['expires' => $expira, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => https()]);
}

/* ---------------- pasta de dados ---------------- */

function pasta_dados(): string
{
    static $pasta = null;
    if ($pasta !== null) return $pasta;
    $raiz = rtrim($_SERVER['DOCUMENT_ROOT'] ?? dirname(__DIR__), '/\\');
    $candidatas = array_filter([
        getenv('DADOS_DIR') ?: null,
        dirname($raiz) . DIRECTORY_SEPARATOR . 'loja-dados',
        dirname(__DIR__) . DIRECTORY_SEPARATOR . 'loja-dados',
    ]);
    foreach ($candidatas as $p) {
        $arq = $p . DIRECTORY_SEPARATOR . 'arquivos';
        if (!is_dir($arq)) @mkdir($arq, 0755, true);
        if (is_dir($arq) && is_writable($p)) {
            // Se a pasta ficou dentro do site, bloqueia o acesso direto pela web
            if (strpos(realpath($p) ?: $p, realpath($raiz) ?: $raiz) === 0 && !file_exists($p . '/.htaccess')) {
                @file_put_contents($p . '/.htaccess', "Require all denied\nDeny from all\n");
            }
            return $pasta = $p;
        }
    }
    erro('Sem permissão de escrita para os dados da loja. Crie a pasta loja-dados ao lado do public_html.', 500);
    return '';
}

function pasta_arquivos(): string
{
    return pasta_dados() . DIRECTORY_SEPARATOR . 'arquivos';
}

function novo_id(int $bytes = 6): string
{
    return bin2hex(random_bytes($bytes));
}

function agora_iso(): string
{
    return gmdate('Y-m-d\TH:i:s.v\Z');
}

function hoje(): string
{
    return gmdate('Y-m-d');
}

function ler_json(string $arquivo, $padrao)
{
    if (!is_file($arquivo)) return $padrao;
    $j = json_decode((string) file_get_contents($arquivo), false);
    return $j === null ? $padrao : $j;
}

/** Grava com arquivo temporário + rename, para nunca deixar o JSON pela metade. */
function gravar_json(string $arquivo, $dados): void
{
    $tmp = $arquivo . '.' . getmypid() . '.tmp';
    file_put_contents($tmp, json_encode($dados, JSON_OPCOES));
    rename($tmp, $arquivo);
}

/** Executa $mudar com o arquivo travado (um pedido de cada vez). */
function com_trava(string $nome, callable $fazer)
{
    $f = fopen(pasta_dados() . DIRECTORY_SEPARATOR . $nome . '.lock', 'c');
    flock($f, LOCK_EX);
    try {
        return $fazer();
    } finally {
        flock($f, LOCK_UN);
        fclose($f);
    }
}

/** Limite simples por IP (robôs): no máximo $max ações em $janela segundos. */
function limite(string $chave, int $max, int $janela): bool
{
    return com_trava('limites', function () use ($chave, $max, $janela) {
        $arq = pasta_dados() . DIRECTORY_SEPARATOR . 'limites.json';
        $l = ler_json($arq, new stdClass());
        $agora = time();
        foreach (get_object_vars($l) as $k => $lista) {
            $l->$k = array_values(array_filter((array) $lista, fn ($t) => $agora - $t < 3600));
            if (!$l->$k) unset($l->$k);
        }
        $k = $chave . ':' . ip();
        $lista = array_values(array_filter((array) ($l->$k ?? []), fn ($t) => $agora - $t < $janela));
        if (count($lista) >= $max) return false;
        $lista[] = $agora;
        $l->$k = $lista;
        gravar_json($arq, $l);
        return true;
    });
}

/* ---------------- dados da loja ---------------- */

function inicial()
{
    static $i = null;
    if ($i === null) {
        $i = json_decode((string) file_get_contents(dirname(__DIR__) . DIRECTORY_SEPARATOR . 'loja-inicial.json'), false);
        if (!$i) erro('Arquivo loja-inicial.json não encontrado. Publique a pasta out/ completa.', 500);
    }
    return json_decode(json_encode($i), false); // cópia
}

function status_pedido(string $s)
{
    static $st = null;
    $st ??= inicial()->status;
    return $st->$s ?? (object) ['nome' => $s, 'cor' => '#6b7280', 'texto' => ''];
}

function config_padrao()
{
    return inicial()->dados->config;
}

/** Junta a configuração salva com a padrão (campos novos ganham o valor padrão). */
function mesclar($padrao, $salvo)
{
    if (!is_object($padrao)) return $salvo ?? $padrao;
    if (!is_object($salvo)) return $padrao;
    $r = clone $padrao;
    foreach (get_object_vars($salvo) as $k => $v) {
        $r->$k = property_exists($r, $k) ? mesclar($r->$k, $v) : $v;
    }
    return $r;
}

function arquivo_loja(): string
{
    return pasta_dados() . DIRECTORY_SEPARATOR . 'loja.json';
}

function ler_loja()
{
    $ini = inicial()->dados;
    $d = ler_json(arquivo_loja(), null);
    if (!is_object($d)) {
        $d = $ini;
    } else {
        if (!isset($d->produtos)) {
            $d->produtos = $ini->produtos;
            $d->categorias = $d->categorias ?? $ini->categorias;
        }
        $d->categorias = $d->categorias ?? [];
        $d->tags = $d->tags ?? [];
        $d->pedidos = $d->pedidos ?? [];
        $d->cupons = $d->cupons ?? [];
        $d->inscritos = $d->inscritos ?? [];
        $d->config = mesclar($ini->config, $d->config ?? null);
    }
    // Financeiro: começa vazio (sem despesas nem funcionários inventados)
    if (!isset($d->financeiro) || !is_object($d->financeiro)) {
        $d->financeiro = (object) ['despesas' => [], 'equipe' => []];
    } else {
        $d->financeiro->despesas = array_values((array) ($d->financeiro->despesas ?? []));
        $d->financeiro->equipe = array_values((array) ($d->financeiro->equipe ?? []));
    }
    // Fiscal / MEI / notas
    if (!isset($d->fiscal) || !is_object($d->fiscal)) {
        $d->fiscal = (object) [
            'config' => (object) [
                'cnpj' => '',
                'empresa' => null,
                'inscricaoMunicipal' => '',
                'inscricaoEstadual' => 'ISENTO',
                'regime' => 'mei',
                'dasMensal' => 8090,
                'dasDiaVencimento' => 20,
                'emissorToken' => '',
                'emissorAmbiente' => 'homologacao',
                'proximoNumeroNfse' => 1,
                'observacoes' => '',
            ],
            'notas' => [],
        ];
    } else {
        if (!isset($d->fiscal->config) || !is_object($d->fiscal->config)) {
            $d->fiscal->config = (object) ['cnpj' => '', 'empresa' => null, 'regime' => 'mei', 'dasMensal' => 8090, 'dasDiaVencimento' => 20, 'emissorToken' => '', 'emissorAmbiente' => 'homologacao', 'proximoNumeroNfse' => 1, 'observacoes' => '', 'inscricaoMunicipal' => '', 'inscricaoEstadual' => 'ISENTO'];
        }
        $d->fiscal->notas = array_values((array) ($d->fiscal->notas ?? []));
    }
    // "Ofertas da semana" sem data: termina em 7 dias
    foreach ($d->config->aparencia->secoes as $s) {
        if (($s->tipo ?? '') === 'oferta' && empty($s->termina)) $s->termina = gmdate('Y-m-d', time() + 7 * 86400);
    }
    return $d;
}

/** Lê, muda e grava a loja de forma segura. Devolve [dados, resultado]. */
function salvar_loja(callable $mudar): array
{
    return com_trava('loja', function () use ($mudar) {
        $d = ler_loja();
        $r = $mudar($d);
        gravar_json(arquivo_loja(), $d);
        return [$d, $r];
    });
}

/* ---------------- utilidades ---------------- */

function so_digitos(?string $s): string
{
    return preg_replace('/\D/', '', $s ?? '');
}

function sem_acento(string $s): string
{
    $mapa = ['á'=>'a','à'=>'a','â'=>'a','ã'=>'a','ä'=>'a','é'=>'e','è'=>'e','ê'=>'e','ë'=>'e','í'=>'i','ì'=>'i','î'=>'i','ï'=>'i','ó'=>'o','ò'=>'o','ô'=>'o','õ'=>'o','ö'=>'o','ú'=>'u','ù'=>'u','û'=>'u','ü'=>'u','ç'=>'c','ñ'=>'n',
        'Á'=>'A','À'=>'A','Â'=>'A','Ã'=>'A','Ä'=>'A','É'=>'E','È'=>'E','Ê'=>'E','Ë'=>'E','Í'=>'I','Ì'=>'I','Î'=>'I','Ï'=>'I','Ó'=>'O','Ò'=>'O','Ô'=>'O','Õ'=>'O','Ö'=>'O','Ú'=>'U','Ù'=>'U','Û'=>'U','Ü'=>'U','Ç'=>'C','Ñ'=>'N'];
    return strtr($s, $mapa);
}

function slugify(string $s): string
{
    $s = strtolower(sem_acento($s));
    $s = preg_replace('/[^a-z0-9]+/', '-', $s);
    return substr(trim($s, '-'), 0, 80);
}

function brl(int $centavos): string
{
    return 'R$ ' . number_format($centavos / 100, 2, ',', '.');
}

function cpf_valido(?string $cpf): bool
{
    $d = so_digitos($cpf);
    if (strlen($d) !== 11 || preg_match('/^(\d)\1{10}$/', $d)) return false;
    for ($t = 9; $t < 11; $t++) {
        $soma = 0;
        for ($i = 0; $i < $t; $i++) $soma += (int) $d[$i] * ($t + 1 - $i);
        $resto = ($soma * 10) % 11;
        if ($resto === 10) $resto = 0;
        if ($resto !== (int) $d[$t]) return false;
    }
    return true;
}

function email_valido(string $e): bool
{
    return (bool) preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/', $e);
}

const FAIXAS_CEP = [
    [1000, 19999, 'SP'], [20000, 28999, 'RJ'], [29000, 29999, 'ES'], [30000, 39999, 'MG'], [40000, 48999, 'BA'], [49000, 49999, 'SE'],
    [50000, 56999, 'PE'], [57000, 57999, 'AL'], [58000, 58999, 'PB'], [59000, 59999, 'RN'], [60000, 63999, 'CE'], [64000, 64999, 'PI'],
    [65000, 65999, 'MA'], [66000, 68899, 'PA'], [68900, 68999, 'AP'], [69000, 69299, 'AM'], [69300, 69399, 'RR'], [69400, 69899, 'AM'],
    [69900, 69999, 'AC'], [70000, 72799, 'DF'], [72800, 72999, 'GO'], [73000, 73699, 'DF'], [73700, 76799, 'GO'], [76800, 76999, 'RO'],
    [77000, 77999, 'TO'], [78000, 78899, 'MT'], [79000, 79999, 'MS'], [80000, 87999, 'PR'], [88000, 89999, 'SC'], [90000, 99999, 'RS'],
];

function uf_do_cep(string $cep): ?string
{
    $d = so_digitos($cep);
    $n = (int) substr($d, 0, 5);
    if (!$n || strlen($d) !== 8) return null;
    foreach (FAIXAS_CEP as [$a, $b, $uf]) if ($n >= $a && $n <= $b) return $uf;
    return null;
}

function zona_do_cep(array $zonas, string $cep)
{
    $uf = uf_do_cep($cep);
    if (!$uf) return null;
    $n = (int) substr(so_digitos($cep), 0, 5);
    $casa = function (string $r) use ($n, $uf) {
        if (preg_match('/^(\d{5})\s*-\s*(\d{5})$/', $r, $m)) return $n >= (int) $m[1] && $n <= (int) $m[2];
        return strtoupper($r) === $uf;
    };
    foreach ($zonas as $z) if ($z->regioes && array_filter($z->regioes, $casa)) return $z;
    foreach ($zonas as $z) if (!$z->regioes) return $z;
    return null;
}

/* ---------------- produtos e preços ---------------- */

function preco_atual($p): ?int
{
    if (!isset($p->preco) || $p->preco === null) return null;
    $promo = $p->precoPromo ?? null;
    if ($promo === null || $promo >= $p->preco) return (int) $p->preco;
    $h = hoje();
    if (!empty($p->promoDe) && $h < $p->promoDe) return (int) $p->preco;
    if (!empty($p->promoAte) && $h > $p->promoAte) return (int) $p->preco;
    return (int) $promo;
}

function em_promocao($p): bool
{
    return isset($p->preco) && $p->preco !== null && preco_atual($p) !== (int) $p->preco;
}

function estoque_de($p, $v = null): ?int
{
    if ($v && isset($v->estoque) && $v->estoque !== null) return (int) $v->estoque;
    return !empty($p->gerenciarEstoque) ? (int) ($p->estoque ?? 0) : null;
}

function disponivel($p, $v = null): bool
{
    if (($p->situacao ?? '') === 'esgotado' && empty($p->gerenciarEstoque)) return false;
    $e = estoque_de($p, $v);
    if ($e === null) return ($p->situacao ?? '') !== 'esgotado';
    return $e > 0 || !empty($p->permitirEncomenda);
}

function achar($lista, callable $f)
{
    foreach ($lista as $x) if ($f($x)) return $x;
    return null;
}

function pix_chave_ativa($cfg): string
{
    $c = trim((string) ($cfg->pagamentos->pix->chave ?? ''));
    return $c !== '' ? $c : trim((string) (getenv('PIX_CHAVE') ?: ''));
}

/* ---------------- vitrine pública ---------------- */

function copiar($o, array $campos): array
{
    $r = [];
    foreach ($campos as $c) if (property_exists($o, $c)) $r[$c] = $o->$c;
    return $r;
}

function vitrine($d): array
{
    $cfg = $d->config;
    $produtos = [];
    foreach ($d->produtos as $p) {
        if (($p->status ?? '') !== 'publicado') continue;
        if (!empty($cfg->produtos->ocultarEsgotados) && ($p->situacao ?? '') === 'esgotado') continue;
        $x = copiar($p, ['id', 'slug', 'nome', 'descricao', 'descricaoCurta', 'tipo', 'preco', 'precoPromo', 'promoDe', 'promoAte', 'gerenciarEstoque', 'estoque', 'situacao', 'permitirEncomenda', 'limitePorPedido', 'vendidoIndividualmente', 'categorias', 'tags', 'imagens', 'destaque', 'marca', 'linkExterno', 'textoBotao', 'ordem', 'vendas', 'criado', 'peso']);
        if (($cfg->produtos->mostrarEstoque ?? '') === 'nunca') unset($x['estoque']);
        $x['atributos'] = array_values(array_filter($p->atributos ?? [], fn ($a) => !empty($a->usarEmVariacoes)));
        $x['variacoes'] = array_values(array_filter($p->variacoes ?? [], fn ($v) => !empty($v->ativa)));
        $produtos[] = $x;
    }
    $pg = $cfg->pagamentos;
    $minimos = [];
    foreach ($cfg->frete->zonas as $z) foreach ($z->metodos as $m) {
        if (!empty($m->ativo) && in_array($m->tipo, ['gratis', 'fixo'], true) && !empty($m->minimo) && $m->minimo > 0) $minimos[] = $m->minimo;
    }
    $pixDesc = ($pg->pix->descontoPercentual ?? 0) > 0 ? $pg->pix->descontoPercentual : DESCONTO_PIX_PADRAO;
    $pagamentos = [];
    if (!empty($pg->pix->ativo) && pix_chave_ativa($cfg) !== '') $pagamentos[] = ['id' => 'pix', 'titulo' => $pg->pix->titulo, 'instrucoes' => $pg->pix->instrucoes, 'desconto' => $pixDesc];
    if (!empty($pg->whatsapp->ativo)) $pagamentos[] = ['id' => 'whatsapp', 'titulo' => $pg->whatsapp->titulo, 'instrucoes' => $pg->whatsapp->instrucoes];
    if (!empty($pg->transferencia->ativo)) $pagamentos[] = ['id' => 'transferencia', 'titulo' => $pg->transferencia->titulo, 'instrucoes' => $pg->transferencia->instrucoes];
    if (!empty($pg->linkCartao->ativo) && !empty($pg->linkCartao->link)) $pagamentos[] = ['id' => 'cartao', 'titulo' => $pg->linkCartao->titulo, 'instrucoes' => $pg->linkCartao->instrucoes, 'credito' => true, 'debito' => true];
    foreach ((array) ($pg->gateways ?? []) as $gid => $g) {
        if (!is_object($g) || empty($g->ativo)) continue;
        $token = trim((string) ($g->accessToken ?? ''));
        $url = trim((string) ($g->checkoutUrl ?? ''));
        if ($token === '' && $url === '') continue;
        $pagamentos[] = [
            'id' => 'gw-' . $gid,
            'titulo' => (string) ($g->titulo ?: $gid),
            'instrucoes' => (string) ($g->instrucoes ?? ''),
            'credito' => !empty($g->credito),
            'debito' => !empty($g->debito),
            'gateway' => true,
        ];
    }
    if (!empty($pg->naEntrega->ativo)) $pagamentos[] = ['id' => 'entrega', 'titulo' => $pg->naEntrega->titulo, 'instrucoes' => $pg->naEntrega->instrucoes, 'soRetirada' => $pg->naEntrega->soRetirada];
    return [
        'produtos' => $produtos,
        'categorias' => $d->categorias,
        'config' => [
            'nome' => $cfg->geral->nome,
            'lojaAberta' => $cfg->geral->lojaAberta,
            'avisoLoja' => $cfg->geral->avisoLoja,
            'whatsapp' => $cfg->geral->whatsapp,
            'estoqueBaixo' => $cfg->produtos->estoqueBaixo,
            'mostrarEstoque' => $cfg->produtos->mostrarEstoque,
            'ordem' => $cfg->produtos->paginaLojaOrdem,
            'avisoImposto' => $cfg->impostos->mostrarAviso,
            'exigirCpf' => $cfg->contas->exigirCpf,
            'exigirTelefone' => $cfg->contas->exigirTelefone,
            'exigirEndereco' => $cfg->frete->exigirEndereco,
            'freteGratisMinimo' => $minimos ? min($minimos) : null,
            'descontoCompraMinimo' => DESCONTO_COMPRA_MINIMO,
            'descontoCompraPct' => DESCONTO_COMPRA_PCT,
            'pixDesconto' => $pixDesc,
            'textoPrivacidade' => $cfg->contas->textoPrivacidade,
            'linkTermos' => $cfg->contas->linkTermos,
            'textoFinalizar' => $cfg->avancado->textoFinalizar,
            'secoes' => array_values(array_filter($cfg->aparencia->secoes, fn ($s) => !empty($s->ativo))),
            'lateralProdutos' => $cfg->aparencia->lateralProdutos ?? [],
            'pagamentos' => $pagamentos,
        ],
        'marca' => $cfg->marca,
    ];
}

/* ---------------- carrinho: preços, cupom e frete ---------------- */

const OPCOES_ENTREGA_APP = [
    ['id' => 'app-99-entregas', 'nome' => '99 Entregas — Você chama o entregador', 'valor' => 0, 'prazo' => 'Retirada pelo app 99 após confirmação do pedido', 'transportadora' => '99 Entregas', 'origem' => 'app-entrega', 'porContaDoCliente' => true],
    ['id' => 'app-uber-entregas', 'nome' => 'Uber Entregas — Você chama o entregador', 'valor' => 0, 'prazo' => 'Retirada pelo app Uber Flash após confirmação do pedido', 'transportadora' => 'Uber Entregas', 'origem' => 'app-entrega', 'porContaDoCliente' => true],
];

/** Conta o pedido do jeito que o servidor vai cobrar (mesma regra de src/lib/loja-tipos.ts → calcular). */
function calcular($d, array $linhas, array $opc): array
{
    $itens = [];
    $pesoKg = 0.0;
    foreach (array_slice($linhas, 0, 60) as $l) {
        $l = (object) $l;
        $pid = (string) ($l->produtoId ?? '');
        $p = achar($d->produtos, fn ($x) => $x->id === $pid && ($x->status ?? '') === 'publicado');
        $q = (int) floor((float) ($l->qtd ?? 0));
        if (!$p || $q < 1) continue;
        $vid = $l->variacaoId ?? null;
        $v = $vid ? achar($p->variacoes ?? [], fn ($x) => $x->id === $vid && !empty($x->ativa)) : null;
        if (($p->tipo ?? '') === 'variavel' && !$v) continue;
        $qtd = min($q, 99);
        if (!empty($p->vendidoIndividualmente)) $qtd = 1;
        if (!empty($p->limitePorPedido)) $qtd = min($qtd, (int) $p->limitePorPedido);
        $base = $v ? (object) ['preco' => $v->preco ?? $p->preco, 'precoPromo' => $v->precoPromo ?? null] : $p;
        $preco = preco_atual($base);
        $est = estoque_de($p, $v);
        $erro = null;
        if (!disponivel($p, $v)) $erro = 'Esgotado';
        elseif ($est !== null && empty($p->permitirEncomenda) && $qtd > $est) {
            $qtd = $est;
            $erro = "Só $est em estoque";
        }
        $pesoKg += (float) ($p->peso ?? 0) * $qtd;
        $item = ['produtoId' => $p->id];
        if ($v) $item['variacaoId'] = $v->id;
        $item['nome'] = $p->nome;
        if ($v) {
            $det = [];
            foreach (get_object_vars($v->atributos ?? new stdClass()) as $k => $x) $det[] = "$k: $x";
            $item['detalhe'] = implode(', ', $det);
        }
        $sku = ($v->sku ?? '') ?: ($p->sku ?? null);
        if ($sku) $item['sku'] = $sku;
        $item['qtd'] = $qtd;
        $item['preco'] = $preco;
        if (!empty($p->imagens[0])) $item['imagem'] = $p->imagens[0];
        if ($erro) $item['erro'] = $erro;
        $itens[] = $item;
    }
    $validos = array_values(array_filter($itens, fn ($i) => empty($i['erro']) || $i['qtd'] > 0));
    $subtotal = 0;
    $temSobConsulta = false;
    foreach ($validos as $i) {
        $subtotal += ($i['preco'] ?? 0) * $i['qtd'];
        if ($i['preco'] === null) $temSobConsulta = true;
    }

    $descontoAutomatico = $subtotal >= DESCONTO_COMPRA_MINIMO ? (int) round($subtotal * DESCONTO_COMPRA_PCT / 100) : 0;

    // Cupom
    $descontoCupom = 0;
    $freteGratis = false;
    $cuponsAplicados = [];
    $erroCupom = null;
    $codigo = strtoupper(trim((string) ($opc['cupom'] ?? '')));
    if ($codigo !== '') {
        $c = achar($d->cupons, fn ($x) => strtoupper($x->codigo) === $codigo);
        $email = strtolower(trim((string) ($opc['email'] ?? '')));
        if (!$c || empty($c->ativo)) $erroCupom = 'Cupom não encontrado.';
        elseif (!empty($c->validade) && hoje() > $c->validade) $erroCupom = 'Este cupom venceu.';
        elseif (!empty($c->limiteUso) && $c->usos >= $c->limiteUso) $erroCupom = 'Este cupom já atingiu o limite de usos.';
        elseif (!empty($c->minimo) && $subtotal < $c->minimo) $erroCupom = 'Cupom válido para compras a partir de ' . brl((int) $c->minimo) . '.';
        elseif (!empty($c->maximo) && $subtotal > $c->maximo) $erroCupom = 'Cupom válido para compras até ' . brl((int) $c->maximo) . '.';
        elseif (!empty($c->emails) && $email !== '' && !in_array($email, array_map('strtolower', $c->emails), true)) $erroCupom = 'Este cupom não vale para este e-mail.';
        elseif (!empty($c->limitePorCliente) && $email !== '' && count(array_filter($c->usadoPor ?? [], fn ($e) => $e === $email)) >= $c->limitePorCliente) $erroCupom = 'Você já usou este cupom.';
        else {
            $vale = function ($i) use ($d, $c) {
                $p = achar($d->produtos, fn ($x) => $x->id === $i['produtoId']);
                if (!$p) return false;
                if (in_array($p->id, $c->excluirProdutos ?? [], true)) return false;
                if (array_intersect($c->excluirCategorias ?? [], $p->categorias ?? [])) return false;
                if (!empty($c->excluirPromocao) && em_promocao($p)) return false;
                if (!empty($c->produtos) && !in_array($p->id, $c->produtos, true)) return false;
                if (!empty($c->categorias) && !array_intersect($c->categorias, $p->categorias ?? [])) return false;
                return $i['preco'] !== null;
            };
            $elegiveis = array_values(array_filter($validos, $vale));
            $baseCupom = 0;
            foreach ($elegiveis as $i) $baseCupom += ($i['preco'] ?? 0) * $i['qtd'];
            if (!$elegiveis && empty($c->freteGratis)) $erroCupom = 'Este cupom não vale para os produtos do carrinho.';
            else {
                if ($c->tipo === 'percentual') $descontoCupom = (int) round($baseCupom * min($c->valor, 100) / 100);
                elseif ($c->tipo === 'fixo-carrinho') $descontoCupom = (int) min($c->valor, $baseCupom);
                else {
                    $n = 0;
                    foreach ($elegiveis as $i) {
                        $q = !empty($c->limiteItens) ? min($i['qtd'], $c->limiteItens - $n) : $i['qtd'];
                        if ($q <= 0) break;
                        $n += $q;
                        $descontoCupom += (int) min($c->valor, $i['preco'] ?? 0) * $q;
                    }
                }
                $freteGratis = !empty($c->freteGratis);
                $cuponsAplicados[] = $c->codigo;
            }
        }
    }
    $desconto = min($descontoAutomatico + $descontoCupom, $subtotal);

    // Frete (zonas do painel + entrega por aplicativo)
    $opcoes = [];
    $cfg = $d->config;
    $erro = null;
    $cep = (string) ($opc['cep'] ?? '');
    $temCep = strlen(so_digitos($cep)) === 8;
    if ($temCep) {
        $uf = uf_do_cep($cep);
        if (!$uf) $erro = 'CEP inválido.';
        elseif (($cfg->geral->vendaPara ?? '') === 'estados' && !in_array($uf, $cfg->geral->estadosVenda ?? [], true)) $erro = "Ainda não entregamos em $uf.";
        else {
            $zona = zona_do_cep($cfg->frete->zonas, $cep);
            foreach ($zona ? $zona->metodos : [] as $m) {
                if (empty($m->ativo)) continue;
                $o = ['id' => $m->id, 'nome' => $m->nome, 'valor' => 0, 'origem' => 'zona'];
                if (!empty($m->prazo)) $o['prazo'] = $m->prazo;
                if ($m->tipo === 'gratis') {
                    if (empty($m->minimo) || $subtotal >= $m->minimo) $opcoes[] = $o;
                    continue;
                }
                if ($m->tipo === 'retirada') $o['valor'] = (int) $m->valor;
                elseif ($m->tipo === 'fixo') $o['valor'] = (!empty($m->minimo) && $subtotal >= $m->minimo) ? 0 : (int) $m->valor;
                else $o['valor'] = (int) $m->valor + (int) max(0, ceil($pesoKg - 1)) * (int) ($m->porKg ?? 0);
                $opcoes[] = $o;
            }
            if ($freteGratis) foreach ($opcoes as &$o) $o['valor'] = 0;
            unset($o);
        }
    }
    // Retirada na loja: sempre disponível (com ou sem CEP), como primeira opção
    $retiradas = [];
    foreach ($cfg->frete->zonas as $z) foreach ($z->metodos as $m) {
        if (!empty($m->ativo) && $m->tipo === 'retirada' && !achar($opcoes, fn ($x) => $x['id'] === $m->id) && !achar($retiradas, fn ($x) => $x['id'] === $m->id)) {
            $o = ['id' => $m->id, 'nome' => $m->nome, 'valor' => (int) $m->valor, 'origem' => 'zona'];
            if (!empty($m->prazo)) $o['prazo'] = $m->prazo;
            $retiradas[] = $o;
        }
    }
    $opcoes = array_merge($retiradas, $opcoes);
    if (!$erro) {
        foreach (OPCOES_ENTREGA_APP as $app) {
            if (!achar($opcoes, fn ($x) => $x['id'] === $app['id'])) $opcoes[] = $app;
        }
    }
    $freteId = $opc['freteId'] ?? null;
    $idsRetirada = ids_retirada($cfg);
    $escolhido = achar($opcoes, fn ($o) => $o['id'] === $freteId)
        ?? ($temCep ? (achar($opcoes, fn ($o) => !in_array($o['id'], $idsRetirada, true)) ?? ($opcoes[0] ?? null)) : achar($opcoes, fn ($o) => in_array($o['id'], $idsRetirada, true)));
    // Retirada escolhida: o CEP de fora da área não impede o pedido
    if ($escolhido && in_array($escolhido['id'], $idsRetirada, true)) $erro = null;
    $frete = $escolhido ? ['metodo' => $escolhido['id'], 'nome' => $escolhido['nome'], 'valor' => $escolhido['valor']] : null;

    // Desconto do Pix
    $total = $subtotal - $desconto + ($frete['valor'] ?? 0);
    $pctPix = ($cfg->pagamentos->pix->descontoPercentual ?? 0) > 0 ? $cfg->pagamentos->pix->descontoPercentual : DESCONTO_PIX_PADRAO;
    if (($opc['pagamento'] ?? '') === 'pix' && $pctPix > 0) {
        $dPix = (int) round(($subtotal - $desconto) * $pctPix / 100);
        $desconto += $dPix;
        $total -= $dPix;
    }
    $r = ['itens' => $itens, 'subtotal' => $subtotal, 'descontoAutomatico' => $descontoAutomatico, 'desconto' => $desconto, 'cuponsAplicados' => $cuponsAplicados];
    if ($erroCupom) $r['erroCupom'] = $erroCupom;
    $r += ['freteGratis' => $freteGratis, 'opcoesFrete' => $opcoes, 'frete' => $frete, 'total' => max(0, $total), 'temSobConsulta' => $temSobConsulta, 'pesoKg' => $pesoKg];
    if ($erro) $r['erro'] = $erro;
    return $r;
}

/** Ids dos métodos de retirada na loja (configurados nas zonas de frete do painel). */
function ids_retirada($cfg): array
{
    $ids = [];
    foreach ($cfg->frete->zonas as $z) foreach ($z->metodos as $m) if (($m->tipo ?? '') === 'retirada') $ids[] = $m->id;
    return $ids;
}

function linhas_do_corpo($b): array
{
    $l = $b->linhas ?? [];
    return is_array($l) ? array_slice($l, 0, 60) : [];
}

/* ---------------- Pix copia e cola (BR Code) ---------------- */

function pix_copia_e_cola(string $chave, string $recebedor, string $cidade, int $valor, string $txid): string
{
    $limpa = function (string $s, int $n) {
        $s = strtoupper(preg_replace('/[^A-Za-z0-9 ]/', '', sem_acento($s)));
        $s = trim(substr($s, 0, $n));
        return $s !== '' ? $s : 'LOJA';
    };
    $campo = fn (string $id, string $v) => $id . str_pad((string) strlen($v), 2, '0', STR_PAD_LEFT) . $v;
    $conta = $campo('00', 'br.gov.bcb.pix') . $campo('01', trim($chave));
    $tx = substr(preg_replace('/[^A-Za-z0-9]/', '', $txid), 0, 25);
    $corpo = $campo('00', '01') . $campo('26', $conta) . $campo('52', '0000') . $campo('53', '986')
        . ($valor > 0 ? $campo('54', number_format($valor / 100, 2, '.', '')) : '')
        . $campo('58', 'BR') . $campo('59', $limpa($recebedor, 25)) . $campo('60', $limpa($cidade, 15))
        . $campo('62', $campo('05', $tx !== '' ? $tx : '***')) . '6304';
    $crc = 0xFFFF;
    for ($i = 0, $n = strlen($corpo); $i < $n; $i++) {
        $crc ^= ord($corpo[$i]) << 8;
        for ($b = 0; $b < 8; $b++) $crc = ($crc & 0x8000) ? (($crc << 1) ^ 0x1021) & 0xFFFF : ($crc << 1) & 0xFFFF;
    }
    return $corpo . str_pad(strtoupper(dechex($crc)), 4, '0', STR_PAD_LEFT);
}

/* ---------------- pedidos ---------------- */

/** Baixa (sinal -1) ou devolve (+1) o estoque e as vendas do pedido. */
function baixar_estoque($d, $p, int $sinal): void
{
    if ($sinal === -1 && !empty($p->estoqueBaixado)) return;
    if ($sinal === 1 && empty($p->estoqueBaixado)) return;
    foreach ($p->itens as $i) {
        $prod = achar($d->produtos, fn ($x) => $x->id === $i->produtoId);
        if (!$prod) continue;
        $prod->vendas = max(0, (int) ($prod->vendas ?? 0) - $sinal * $i->qtd);
        $v = !empty($i->variacaoId) ? achar($prod->variacoes ?? [], fn ($x) => $x->id === $i->variacaoId) : null;
        if ($v && isset($v->estoque) && $v->estoque !== null) $v->estoque += $sinal * $i->qtd;
        elseif (!empty($prod->gerenciarEstoque)) {
            $prod->estoque = (int) ($prod->estoque ?? 0) + $sinal * $i->qtd;
            $prod->situacao = $prod->estoque > $d->config->produtos->estoqueEsgotado ? 'em-estoque' : (!empty($prod->permitirEncomenda) ? 'encomenda' : 'esgotado');
        }
    }
    $p->estoqueBaixado = $sinal === -1;
}

const DEVOLVE_ESTOQUE = ['cancelado', 'reembolsado', 'falhou'];

function mudar_status($d, $p, string $status): void
{
    if ($p->status === $status) return;
    $antes = $p->status;
    $p->status = $status;
    $p->alterado = agora_iso();
    baixar_estoque($d, $p, in_array($status, DEVOLVE_ESTOQUE, true) ? 1 : -1);
    if (in_array($status, ['processando', 'concluido'], true) && empty($p->pagamento->pagoEm)) $p->pagamento->pagoEm = $p->alterado;
    array_unshift($p->notas, (object) ['id' => novo_id(), 'texto' => 'Status: ' . status_pedido($antes)->nome . ' → ' . status_pedido($status)->nome . '.', 'em' => $p->alterado, 'paraCliente' => false, 'autor' => 'sistema']);
}

/* ---------------- gateways de pagamento ---------------- */

function url_loja_base(): string
{
    $https = https() ? 'https' : 'http';
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    return $https . '://' . $host;
}

function http_json(string $metodo, string $url, array $headers, $corpo = null): array
{
    $ch = curl_init($url);
    $h = array_merge(['Content-Type: application/json', 'Accept: application/json'], $headers);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CUSTOMREQUEST => $metodo,
        CURLOPT_HTTPHEADER => $h,
        CURLOPT_TIMEOUT => 25,
    ]);
    if ($corpo !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($corpo, JSON_OPCOES));
    $raw = curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    if ($raw === false) return ['ok' => false, 'erro' => $err ?: 'Falha de rede', 'code' => 0];
    $j = json_decode($raw, true);
    return ['ok' => $code >= 200 && $code < 300, 'code' => $code, 'json' => is_array($j) ? $j : null, 'raw' => $raw];
}

/** Monta link de pagamento do gateway (Mercado Pago Checkout Pro, Asaas, Stripe Checkout, ou URL configurada). */
function link_pagamento_gateway(string $gid, $g, $pedido): ?array
{
    if (!is_object($g) || empty($g->ativo)) return null;
    $token = trim((string) ($g->accessToken ?? ''));
    $urlCfg = trim((string) ($g->checkoutUrl ?? ''));
    $instrucoes = (string) ($g->instrucoes ?? '');
    $base = url_loja_base();
    $retorno = $base . '/rastrear/?codigo=' . rawurlencode((string) $pedido->numero) . '&chave=' . rawurlencode((string) $pedido->chave);
    $valorReais = round(((int) $pedido->total) / 100, 2);
    $itensMp = [];
    foreach ($pedido->itens as $i) {
        if (($i->preco ?? null) === null) continue;
        $itensMp[] = [
            'title' => mb_substr((string) $i->nome, 0, 120),
            'quantity' => (int) $i->qtd,
            'unit_price' => round(((int) $i->preco) / 100, 2),
            'currency_id' => 'BRL',
        ];
    }
    if (!$itensMp && $valorReais > 0) {
        $itensMp[] = ['title' => 'Pedido #' . $pedido->numero, 'quantity' => 1, 'unit_price' => $valorReais, 'currency_id' => 'BRL'];
    }

    if ($gid === 'mercado-pago' && $token !== '') {
        $pref = [
            'items' => $itensMp,
            'external_reference' => (string) $pedido->numero,
            'notification_url' => $base . '/api/loja/webhook-pagamento?gw=mercado-pago',
            'back_urls' => ['success' => $retorno, 'pending' => $retorno, 'failure' => $retorno],
            'auto_return' => 'approved',
            'statement_descriptor' => mb_substr((string) (ler_loja()->config->geral->nome ?? 'Loja'), 0, 13),
            'payer' => [
                'name' => (string) ($pedido->cliente->nome ?? ''),
                'email' => (string) ($pedido->cliente->email ?? ''),
            ],
        ];
        if (!empty($pedido->cliente->telefone)) $pref['payer']['phone'] = ['number' => so_digitos($pedido->cliente->telefone)];
        $r = http_json('POST', 'https://api.mercadopago.com/checkout/preferences', ['Authorization: Bearer ' . $token], $pref);
        $init = ($g->modo ?? '') === 'teste'
            ? ($r['json']['sandbox_init_point'] ?? $r['json']['init_point'] ?? null)
            : ($r['json']['init_point'] ?? $r['json']['sandbox_init_point'] ?? null);
        if ($init) return ['link' => $init, 'instrucoes' => $instrucoes, 'transacao' => (string) ($r['json']['id'] ?? '')];
    }

    if ($gid === 'asaas' && $token !== '') {
        $asaasBase = (($g->modo ?? '') === 'teste') ? 'https://sandbox.asaas.com/api/v3' : 'https://api.asaas.com/v3';
        $r = http_json('POST', $asaasBase . '/paymentLinks', ['access_token: ' . $token], [
            'name' => 'Pedido #' . $pedido->numero,
            'description' => 'Pagamento do pedido #' . $pedido->numero,
            'billingType' => 'UNDEFINED',
            'chargeType' => 'DETACHED',
            'value' => $valorReais,
            'dueDateLimitDays' => 3,
            'notificationEnabled' => true,
            'externalReference' => (string) $pedido->numero,
        ]);
        $url = $r['json']['url'] ?? null;
        if ($url) return ['link' => $url, 'instrucoes' => $instrucoes, 'transacao' => (string) ($r['json']['id'] ?? '')];
    }

    if ($gid === 'stripe' && $token !== '') {
        $line = [];
        foreach ($pedido->itens as $i) {
            if (($i->preco ?? null) === null) continue;
            $line[] = [
                'price_data' => [
                    'currency' => 'brl',
                    'product_data' => ['name' => mb_substr((string) $i->nome, 0, 120)],
                    'unit_amount' => (int) $i->preco,
                ],
                'quantity' => (int) $i->qtd,
            ];
        }
        if (!$line && (int) $pedido->total > 0) {
            $line[] = [
                'price_data' => [
                    'currency' => 'brl',
                    'product_data' => ['name' => 'Pedido #' . $pedido->numero],
                    'unit_amount' => (int) $pedido->total,
                ],
                'quantity' => 1,
            ];
        }
        $ch = curl_init('https://api.stripe.com/v1/checkout/sessions');
        $campos = [
            'mode' => 'payment',
            'success_url' => $retorno . '&pago=1',
            'cancel_url' => $retorno,
            'client_reference_id' => (string) $pedido->numero,
        ];
        foreach ($line as $idx => $li) {
            $campos["line_items[$idx][quantity]"] = $li['quantity'];
            $campos["line_items[$idx][price_data][currency]"] = $li['price_data']['currency'];
            $campos["line_items[$idx][price_data][unit_amount]"] = $li['price_data']['unit_amount'];
            $campos["line_items[$idx][price_data][product_data][name]"] = $li['price_data']['product_data']['name'];
        }
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_USERPWD => $token . ':',
            CURLOPT_POSTFIELDS => http_build_query($campos),
            CURLOPT_TIMEOUT => 25,
        ]);
        $raw = curl_exec($ch);
        curl_close($ch);
        $j = json_decode((string) $raw, true);
        if (!empty($j['url'])) return ['link' => $j['url'], 'instrucoes' => $instrucoes, 'transacao' => (string) ($j['id'] ?? '')];
    }

    if ($urlCfg !== '') return ['link' => $urlCfg, 'instrucoes' => $instrucoes, 'transacao' => ''];
    if ($token !== '') return ['link' => '', 'instrucoes' => $instrucoes . "\n\nPedido #{$pedido->numero} · total " . brl((int) $pedido->total) . '. Conclua o pagamento na sua conta do gateway ou envie o link de cobrança ao cliente.', 'transacao' => ''];
    return null;
}

/* ---------------- painel: senha e sessão ---------------- */

const COOKIE_ADMIN = 'cc-loja-admin';

function arquivo_senha(): string
{
    return pasta_dados() . DIRECTORY_SEPARATOR . 'senha.json';
}

function ler_senha()
{
    return ler_json(arquivo_senha(), null);
}

function senha_definida(): bool
{
    return (bool) getenv('ADMIN_SENHA') || is_file(arquivo_senha());
}

function segredo_admin(): string
{
    return (string) (getenv('ADMIN_SEGREDO') ?: (ler_senha()->segredo ?? (getenv('ADMIN_SENHA') ?: '')));
}

function sessao_admin_valida(): bool
{
    $v = $_COOKIE[COOKIE_ADMIN] ?? '';
    $partes = explode('.', $v);
    if (count($partes) !== 2) return false;
    [$ate, $ass] = $partes;
    if (!ctype_digit($ate) || (int) $ate < time()) return false;
    $s = segredo_admin();
    if ($s === '') return false;
    return hash_equals(hash_hmac('sha256', $ate, $s), $ass);
}

function exigir_admin(): void
{
    if (!sessao_admin_valida()) erro('Entre no painel da loja.', 401);
}
