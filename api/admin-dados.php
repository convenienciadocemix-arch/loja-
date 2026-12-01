<?php
/**
 * GET  /api/loja/admin/dados — todos os dados da loja (só com a sessão do painel).
 * POST /api/loja/admin/dados — todas as alterações do painel ({ acao: ... }).
 */
require __DIR__ . '/_base.php';
exigir_admin();

if (metodo() === 'GET') responder(ler_loja());
if (metodo() !== 'POST') erro('Método não permitido.', 405);

$b = corpo();
if (!is_object($b) || empty($b->acao)) erro('Pedido inválido.');
$agora = agora_iso();

/** Cópia profunda de um objeto (como structuredClone). */
function clonar($o)
{
    return json_decode(json_encode($o, JSON_OPCOES), false);
}

function juntar($a, $b)
{
    return (object) array_merge((array) $a, (array) $b);
}

$ids = fn () => array_map('strval', (array) ($b->ids ?? []));

try {
    [$d, $r] = salvar_loja(function ($d) use ($b, $agora, $ids) {
        switch ($b->acao) {
            case 'salvar-produto':
                $p = clonar($b->produto);
                $p->alterado = $agora;
                if (trim((string) ($p->nome ?? '')) === '') throw new RuntimeException('Dê um nome ao produto.');
                $p->slug = slugify((string) (($p->slug ?? '') ?: $p->nome));
                if (achar($d->produtos, fn ($x) => $x->slug === $p->slug && $x->id !== ($p->id ?? null))) $p->slug .= '-' . substr(novo_id(), 0, 4);
                if (!empty($p->gerenciarEstoque) && ($p->tipo ?? '') !== 'variavel') {
                    $p->situacao = (int) ($p->estoque ?? 0) > $d->config->produtos->estoqueEsgotado ? 'em-estoque' : (!empty($p->permitirEncomenda) ? 'encomenda' : 'esgotado');
                }
                foreach ($p->tags ?? [] as $t) if (!in_array($t, $d->tags, true)) $d->tags[] = $t;
                foreach ($d->produtos as $i => $x) {
                    if ($x->id === ($p->id ?? null)) {
                        $d->produtos[$i] = juntar($x, $p);
                        return $p->id;
                    }
                }
                $p->id = novo_id();
                $p->criado = $agora;
                $p->vendas = 0;
                array_unshift($d->produtos, $p);
                return $p->id;

            case 'excluir-produtos':
                $lista = $ids();
                $d->produtos = array_values(array_filter($d->produtos, fn ($p) => !in_array($p->id, $lista, true)));
                return true;

            case 'produtos-em-massa':
                $lista = $ids();
                $m = clonar($b->mudar ?? new stdClass());
                $categoria = $m->categoria ?? null;
                $ajuste = $m->ajustePreco ?? null;
                unset($m->categoria, $m->ajustePreco);
                foreach ($d->produtos as $p) {
                    if (!in_array($p->id, $lista, true)) continue;
                    foreach (get_object_vars($m) as $k => $v) $p->$k = $v;
                    if ($categoria && !in_array($categoria, $p->categorias, true)) $p->categorias[] = $categoria;
                    if ($ajuste && $p->preco !== null) $p->preco = max(0, (int) round($p->preco * (1 + $ajuste / 100)));
                    $p->alterado = $agora;
                }
                return true;

            case 'duplicar-produto':
                $o = achar($d->produtos, fn ($x) => $x->id === ($b->id ?? ''));
                if (!$o) throw new RuntimeException('Produto não encontrado.');
                $c = clonar($o);
                $c->id = novo_id();
                $c->nome = $o->nome . ' (cópia)';
                $c->slug = $o->slug . '-copia-' . substr(novo_id(), 0, 4);
                $c->status = 'rascunho';
                $c->vendas = 0;
                $c->criado = $agora;
                $c->alterado = $agora;
                array_unshift($d->produtos, $c);
                return $c->id;

            case 'salvar-categoria':
                $c = clonar($b->categoria);
                $c->slug = slugify((string) (($c->slug ?? '') ?: ($c->nome ?? '')));
                if (trim((string) ($c->nome ?? '')) === '') throw new RuntimeException('Dê um nome à categoria.');
                foreach ($d->categorias as $i => $x) {
                    if ($x->id === ($c->id ?? null)) {
                        $d->categorias[$i] = $c;
                        return true;
                    }
                }
                $c->id = achar($d->categorias, fn ($x) => $x->id === $c->slug) ? novo_id() : $c->slug;
                $d->categorias[] = $c;
                return true;

            case 'excluir-categoria':
                $id = (string) ($b->id ?? '');
                $d->categorias = array_values(array_filter($d->categorias, fn ($c) => $c->id !== $id));
                foreach ($d->categorias as $c) if (($c->pai ?? null) === $id) $c->pai = null;
                foreach ($d->produtos as $p) $p->categorias = array_values(array_filter($p->categorias, fn ($x) => $x !== $id));
                return true;

            case 'salvar-tags':
                $d->tags = array_values(array_unique(array_filter(array_map(fn ($t) => trim((string) $t), (array) ($b->tags ?? [])))));
                foreach ($d->produtos as $p) $p->tags = array_values(array_filter($p->tags ?? [], fn ($t) => in_array($t, $d->tags, true)));
                return true;

            case 'salvar-cupom':
                $c = clonar($b->cupom);
                $c->codigo = preg_replace('/\s+/', '', strtoupper(trim((string) ($c->codigo ?? ''))));
                if ($c->codigo === '') throw new RuntimeException('Dê um código ao cupom.');
                if (achar($d->cupons, fn ($x) => $x->codigo === $c->codigo && $x->id !== ($c->id ?? null))) throw new RuntimeException('Já existe um cupom com este código.');
                foreach ($d->cupons as $i => $x) {
                    if ($x->id === ($c->id ?? null)) {
                        $d->cupons[$i] = juntar($x, $c);
                        return true;
                    }
                }
                $c->id = novo_id();
                $c->usos = 0;
                $c->usadoPor = [];
                $c->criado = $agora;
                array_unshift($d->cupons, $c);
                return true;

            case 'excluir-cupom':
                $d->cupons = array_values(array_filter($d->cupons, fn ($c) => $c->id !== ($b->id ?? '')));
                return true;

            case 'status-pedido':
                $lista = $ids();
                foreach ($d->pedidos as $p) if (in_array($p->id, $lista, true)) mudar_status($d, $p, (string) $b->status);
                return true;

            case 'nota-pedido':
                $p = achar($d->pedidos, fn ($x) => $x->id === ($b->id ?? ''));
                $texto = trim((string) ($b->texto ?? ''));
                if (!$p || $texto === '') throw new RuntimeException('Escreva a nota.');
                array_unshift($p->notas, (object) ['id' => novo_id(), 'texto' => $texto, 'em' => $agora, 'paraCliente' => !empty($b->paraCliente), 'autor' => 'loja']);
                return true;

            case 'salvar-pedido':
                $n = $b->pedido ?? new stdClass();
                $p = achar($d->pedidos, fn ($x) => $x->id === ($n->id ?? ''));
                if (!$p) throw new RuntimeException('Pedido não encontrado.');
                $tinha = $p->rastreio->codigo ?? null;
                $p->cliente = $n->cliente ?? $p->cliente;
                $p->entrega = $n->entrega ?? null;
                if (!empty($n->rastreio->codigo)) $p->rastreio = $n->rastreio;
                else unset($p->rastreio);
                $p->observacao = $n->observacao ?? null;
                $p->alterado = $agora;
                if (!empty($p->rastreio->codigo) && $p->rastreio->codigo !== $tinha) {
                    array_unshift($p->notas, (object) ['id' => novo_id(), 'texto' => "Código de rastreio: {$p->rastreio->codigo} ({$p->rastreio->transportadora}).", 'em' => $agora, 'paraCliente' => true, 'autor' => 'loja']);
                }
                return true;

            case 'excluir-pedidos':
                $lista = $ids();
                $d->pedidos = array_values(array_filter($d->pedidos, fn ($p) => !in_array($p->id, $lista, true)));
                return true;

            case 'salvar-config':
                if (!is_object($b->config ?? null)) throw new RuntimeException('Configuração inválida.');
                $d->config = $b->config;
                return true;

            case 'restaurar-config':
                $parte = (string) ($b->parte ?? '');
                $padrao = config_padrao();
                if (!property_exists($padrao, $parte)) throw new RuntimeException('Parte desconhecida.');
                $d->config->$parte = $padrao->$parte;
                return true;

            case 'salvar-despesa':
                if (!isset($d->financeiro) || !is_object($d->financeiro)) $d->financeiro = (object) ['despesas' => [], 'equipe' => []];
                $x = clonar($b->despesa);
                if (trim((string) ($x->nome ?? '')) === '') throw new RuntimeException('Dê um nome à despesa.');
                if ((int) ($x->valor ?? 0) < 0) throw new RuntimeException('O valor não pode ser negativo.');
                $x->alterado = $agora;
                $x->reajustes = array_values((array) ($x->reajustes ?? []));
                foreach ($d->financeiro->despesas as $i => $ant) {
                    if ($ant->id === ($x->id ?? null)) {
                        $antes = (int) ($ant->valor ?? 0);
                        $novo = (int) ($x->valor ?? 0);
                        if ($antes !== $novo && $antes > 0) {
                            array_unshift($x->reajustes, (object) [
                                'em' => $agora,
                                'valorAnterior' => $antes,
                                'valorNovo' => $novo,
                                'motivo' => (string) ($b->motivoReajuste ?? ''),
                            ]);
                        }
                        $d->financeiro->despesas[$i] = juntar($ant, $x);
                        return $ant->id;
                    }
                }
                $x->id = novo_id();
                $x->criado = $agora;
                array_unshift($d->financeiro->despesas, $x);
                return $x->id;

            case 'excluir-despesa':
                if (!isset($d->financeiro)) return true;
                $d->financeiro->despesas = array_values(array_filter($d->financeiro->despesas ?? [], fn ($x) => $x->id !== ($b->id ?? '')));
                return true;

            case 'salvar-funcionario':
                if (!isset($d->financeiro) || !is_object($d->financeiro)) $d->financeiro = (object) ['despesas' => [], 'equipe' => []];
                $x = clonar($b->funcionario);
                if (trim((string) ($x->nome ?? '')) === '') throw new RuntimeException('Informe o nome do colaborador.');
                $x->alterado = $agora;
                $x->responsabilidades = array_values((array) ($x->responsabilidades ?? []));
                foreach ($d->financeiro->equipe as $i => $ant) {
                    if ($ant->id === ($x->id ?? null)) {
                        $d->financeiro->equipe[$i] = juntar($ant, $x);
                        return $ant->id;
                    }
                }
                $x->id = novo_id();
                $x->criado = $agora;
                // Status padrão: simulado (não gera despesa automática)
                if (empty($x->status)) $x->status = 'simulado';
                array_unshift($d->financeiro->equipe, $x);
                return $x->id;

            case 'excluir-funcionario':
                if (!isset($d->financeiro)) return true;
                $d->financeiro->equipe = array_values(array_filter($d->financeiro->equipe ?? [], fn ($x) => $x->id !== ($b->id ?? '')));
                return true;

            case 'consultar-cnpj':
                $cnpj = preg_replace('/\D/', '', (string) ($b->cnpj ?? ''));
                if (strlen($cnpj) !== 14) throw new RuntimeException('Informe um CNPJ com 14 dígitos.');
                $url = 'https://brasilapi.com.br/api/cnpj/v1/' . $cnpj;
                $ch = curl_init($url);
                curl_setopt_array($ch, [
                    CURLOPT_RETURNTRANSFER => true,
                    CURLOPT_TIMEOUT => 20,
                    CURLOPT_HTTPHEADER => ['Accept: application/json', 'User-Agent: LojaDoceriaPainel/1.0'],
                ]);
                $raw = curl_exec($ch);
                $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
                $err = curl_error($ch);
                curl_close($ch);
                if ($raw === false) throw new RuntimeException('Falha ao consultar CNPJ: ' . ($err ?: 'rede'));
                $j = json_decode($raw, true);
                if ($code === 404 || !is_array($j)) throw new RuntimeException('CNPJ não encontrado na Receita Federal.');
                if ($code >= 400) throw new RuntimeException((string) ($j['message'] ?? 'Não foi possível consultar o CNPJ.'));
                $sec = [];
                foreach ((array) ($j['cnaes_secundarios'] ?? []) as $c) {
                    $sec[] = ['codigo' => (string) ($c['codigo'] ?? ''), 'descricao' => (string) ($c['descricao'] ?? '')];
                }
                $meiRaw = $j['opcao_pelo_mei'] ?? null;
                $mei = $meiRaw === true || strtoupper((string) $meiRaw) === 'SIM'
                    || str_contains(mb_strtolower((string) ($j['natureza_juridica'] ?? '')), 'mei')
                    || str_contains(mb_strtoupper((string) ($j['descricao_porte'] ?? $j['porte'] ?? '')), 'MEI');
                $log = trim(implode(' ', array_filter([(string) ($j['descricao_tipo_de_logradouro'] ?? ''), (string) ($j['logradouro'] ?? '')])));
                $fmt = substr($cnpj, 0, 2) . '.' . substr($cnpj, 2, 3) . '.' . substr($cnpj, 5, 3) . '/' . substr($cnpj, 8, 4) . '-' . substr($cnpj, 12, 2);
                $empresa = [
                    'cnpj' => $fmt,
                    'razaoSocial' => (string) ($j['razao_social'] ?? $j['nome'] ?? ''),
                    'nomeFantasia' => (string) ($j['nome_fantasia'] ?? ''),
                    'situacao' => (string) ($j['descricao_situacao_cadastral'] ?? $j['situacao_cadastral'] ?? ''),
                    'dataSituacao' => (string) ($j['data_situacao_cadastral'] ?? ''),
                    'dataAbertura' => (string) ($j['data_inicio_atividade'] ?? ''),
                    'naturezaJuridica' => (string) ($j['natureza_juridica'] ?? $j['descricao_natureza_juridica'] ?? ''),
                    'porte' => (string) ($j['descricao_porte'] ?? $j['porte'] ?? ''),
                    'capitalSocial' => (string) ($j['capital_social'] ?? ''),
                    'mei' => $mei,
                    'dataOpcaoMei' => (string) ($j['data_opcao_pelo_mei'] ?? ''),
                    'dataExclusaoMei' => (string) ($j['data_exclusao_do_mei'] ?? ''),
                    'cnae' => (string) ($j['cnae_fiscal'] ?? ''),
                    'cnaeDescricao' => (string) ($j['cnae_fiscal_descricao'] ?? ''),
                    'cnaesSecundarios' => $sec,
                    'endereco' => [
                        'logradouro' => $log,
                        'numero' => (string) ($j['numero'] ?? ''),
                        'complemento' => (string) ($j['complemento'] ?? ''),
                        'bairro' => (string) ($j['bairro'] ?? ''),
                        'cep' => (string) ($j['cep'] ?? ''),
                        'municipio' => (string) ($j['municipio'] ?? ''),
                        'uf' => (string) ($j['uf'] ?? ''),
                    ],
                    'telefone' => (string) ($j['ddd_telefone_1'] ?? $j['telefone'] ?? ''),
                    'email' => (string) ($j['email'] ?? ''),
                    'consultadoEm' => $agora,
                ];
                // Já grava no fiscal para o painel refletir na hora
                if (!isset($d->fiscal) || !is_object($d->fiscal)) {
                    $d->fiscal = (object) ['config' => (object) [], 'notas' => []];
                }
                if (!isset($d->fiscal->config) || !is_object($d->fiscal->config)) $d->fiscal->config = (object) [];
                $d->fiscal->config->cnpj = $fmt;
                $d->fiscal->config->empresa = json_decode(json_encode($empresa, JSON_OPCOES));
                if ($mei) $d->fiscal->config->regime = 'mei';
                return $empresa;

            case 'salvar-fiscal-config':
                if (!is_object($b->config ?? null) && !is_array($b->config ?? null)) throw new RuntimeException('Configuração fiscal inválida.');
                if (!isset($d->fiscal) || !is_object($d->fiscal)) $d->fiscal = (object) ['config' => (object) [], 'notas' => []];
                $d->fiscal->config = json_decode(json_encode($b->config, JSON_OPCOES));
                $d->fiscal->notas = array_values((array) ($d->fiscal->notas ?? []));
                return true;

            case 'salvar-nota-fiscal':
                if (!isset($d->fiscal) || !is_object($d->fiscal)) $d->fiscal = (object) ['config' => (object) ['proximoNumeroNfse' => 1], 'notas' => []];
                $x = clonar($b->nota);
                if (trim((string) ($x->clienteNome ?? '')) === '') throw new RuntimeException('Informe o nome do cliente.');
                if ((int) ($x->valor ?? 0) <= 0) throw new RuntimeException('Informe o valor da nota.');
                $x->alterado = $agora;
                $emitir = !empty($b->emitir);
                $token = trim((string) ($d->fiscal->config->emissorToken ?? ''));
                if ($emitir && $token !== '') {
                    $baseFocus = (($d->fiscal->config->emissorAmbiente ?? '') === 'producao')
                        ? 'https://api.focusnfe.com.br'
                        : 'https://homologacao.focusnfe.com.br';
                    $ref = 'loja-' . ($x->id ?: novo_id());
                    $corpoNf = [
                        'data_emissao' => gmdate('Y-m-d'),
                        'natureza_operacao' => 'Prestação de serviço',
                        'prestador' => ['cnpj' => preg_replace('/\D/', '', (string) ($d->fiscal->config->cnpj ?? ''))],
                        'tomador' => [
                            'cpf' => preg_replace('/\D/', '', (string) ($x->clienteDoc ?? '')),
                            'razao_social' => (string) $x->clienteNome,
                        ],
                        'servico' => [
                            'discriminacao' => (string) ($x->descricao ?? 'Serviços'),
                            'valor_servicos' => round(((int) $x->valor) / 100, 2),
                            'iss_retido' => 'false',
                        ],
                    ];
                    $ch = curl_init($baseFocus . '/v2/nfse?ref=' . rawurlencode($ref));
                    curl_setopt_array($ch, [
                        CURLOPT_RETURNTRANSFER => true,
                        CURLOPT_POST => true,
                        CURLOPT_USERPWD => $token . ':',
                        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
                        CURLOPT_POSTFIELDS => json_encode($corpoNf, JSON_OPCOES),
                        CURLOPT_TIMEOUT => 30,
                    ]);
                    $raw = curl_exec($ch);
                    $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
                    curl_close($ch);
                    $resp = json_decode((string) $raw, true);
                    if ($code >= 200 && $code < 300) {
                        $x->status = 'emitida';
                        $x->emitidaEm = $agora;
                        $x->protocolo = (string) ($resp['ref'] ?? $ref);
                        $x->urlPdf = (string) ($resp['caminho_danfse'] ?? $resp['url'] ?? '');
                        $x->erro = null;
                    } else {
                        $x->status = 'erro';
                        $x->erro = (string) ($resp['mensagem'] ?? $resp['message'] ?? 'Falha na emissão pela API. Emita no NFS-e Nacional e cole o PDF.');
                    }
                } elseif ($emitir) {
                    $x->status = 'emitida';
                    $x->emitidaEm = $agora;
                }
                foreach ($d->fiscal->notas as $i => $ant) {
                    if ($ant->id === ($x->id ?? null) && ($x->id ?? '') !== '') {
                        $d->fiscal->notas[$i] = juntar($ant, $x);
                        return $ant->id;
                    }
                }
                $x->id = novo_id();
                $x->criado = $agora;
                if (empty($x->numero)) $x->numero = (string) ((int) ($d->fiscal->config->proximoNumeroNfse ?? 1));
                $d->fiscal->config->proximoNumeroNfse = max((int) ($d->fiscal->config->proximoNumeroNfse ?? 1), (int) $x->numero) + 1;
                array_unshift($d->fiscal->notas, $x);
                return $x->id;

            case 'excluir-nota-fiscal':
                if (!isset($d->fiscal)) return true;
                $d->fiscal->notas = array_values(array_filter($d->fiscal->notas ?? [], fn ($x) => $x->id !== ($b->id ?? '')));
                return true;
        }
        throw new RuntimeException('Ação desconhecida.');
    });
} catch (RuntimeException $e) {
    erro($e->getMessage());
}
responder(['ok' => true, 'r' => $r, 'dados' => $d]);
