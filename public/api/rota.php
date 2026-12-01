<?php
/**
 * /produto/<slug>/ e /categoria/<slug>/ que não existem como página pronta do build (criados depois no painel ou inexistentes).
 *  - Existe na loja: entrega a página-modelo com título, descrição, canonical e imagem do produto/categoria (indexável).
 *  - Não existe: HTTP 404 real com a página 404 da loja (evita "soft 404").
 */
require __DIR__ . '/_base.php';

$tipo = ($_GET['tipo'] ?? '') === 'categoria' ? 'categoria' : 'produto';
$slug = (string) ($_GET['slug'] ?? '');
$raiz = dirname(__DIR__);
$base = (https() ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost');

function pagina_404(string $raiz): void
{
    http_response_code(404);
    header('Content-Type: text/html; charset=utf-8');
    readfile($raiz . '/404.html');
    exit;
}

function attr(string $s): string
{
    return htmlspecialchars($s, ENT_QUOTES | ENT_HTML5, 'UTF-8');
}

function resumo(string $t, int $max = 158): string
{
    $t = trim(preg_replace('/\s+/u', ' ', $t));
    if (mb_strlen($t) <= $max) return $t;
    return rtrim(preg_replace('/\s+\S*$/u', '', mb_substr($t, 0, $max - 1))) . '…';
}

$v = vitrine(ler_loja());
if ($tipo === 'produto') {
    $p = null;
    foreach ($v['produtos'] as $x) if ($x['slug'] === $slug) { $p = $x; break; }
    if (!$p) pagina_404($raiz);
    $titulo = $p['nome'] . ': preço e disponibilidade | ' . $v['config']['nome'];
    $descricao = resumo(trim(($p['descricaoCurta'] ?? '') ?: ($p['descricao'] ?? $p['nome'])) . ' Retire na Doce Mix, no Jardim São João (Francisco Morato), ou peça pelo WhatsApp.');
    $url = $base . '/produto/' . rawurlencode($slug) . '/';
    $imagem = !empty($p['imagens'][0]) ? $p['imagens'][0] : '/marca/previa.jpg';
    $modelo = $raiz . '/produto/_/index.html';
} else {
    $c = null;
    foreach ($v['categorias'] as $x) if (($x->slug ?: $x->id) === $slug || $x->id === $slug) { $c = $x; break; }
    $qtd = 0;
    if ($c) foreach ($v['produtos'] as $p) if (in_array($c->id, $p['categorias'] ?? [], true)) $qtd++;
    if (!$c || !$qtd) pagina_404($raiz);
    $titulo = $c->nome . ' em Francisco Morato | ' . $v['config']['nome'];
    $descricao = resumo(trim((string) ($c->descricao ?? '')) ?: "$qtd opções de " . mb_strtolower($c->nome) . ' na Conveniência Doce Mix, no Jardim São João, Francisco Morato.');
    $url = $base . '/categoria/' . rawurlencode($c->slug ?: $c->id) . '/';
    $imagem = '/marca/previa.jpg';
    $modelo = $raiz . '/categoria/_/index.html';
}

$html = (string) file_get_contents($modelo);
$imgAbs = preg_match('#^https?://#', $imagem) ? $imagem : $base . $imagem;
$html = preg_replace('#<title>.*?</title>#s', '<title>' . attr($titulo) . '</title>', $html, 1);
$html = preg_replace('#<meta name="robots"[^>]*/?>#', '', $html);
$html = preg_replace('#<meta name="description"[^>]*/?>#', '', $html);
$html = preg_replace('#<link rel="canonical"[^>]*/?>#', '', $html);
$html = preg_replace('#<meta property="og:(title|description|url|image)[^"]*"[^>]*/?>#', '', $html);
$extra = '<meta name="description" content="' . attr($descricao) . '"/>'
    . '<link rel="canonical" href="' . attr($url) . '"/>'
    . '<meta property="og:title" content="' . attr($titulo) . '"/>'
    . '<meta property="og:description" content="' . attr($descricao) . '"/>'
    . '<meta property="og:url" content="' . attr($url) . '"/>'
    . '<meta property="og:image" content="' . attr($imgAbs) . '"/>';
$html = preg_replace('#</title>#', '</title>' . $extra, $html, 1);

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
echo $html;
