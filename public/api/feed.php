<?php
/**
 * /feed.xml — feed de produtos para o Google Merchant Center (RSS 2.0 com o namespace g:).
 * Mesmos dados da loja: preço atual (e preço promocional dentro do período), disponibilidade e foto.
 * Sem GTIN (a loja não tem os códigos de barras cadastrados): identifier_exists = no quando não há marca.
 * Produtos sem preço (sob consulta) ficam fora.
 */
require __DIR__ . '/_base.php';
$base = (https() ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost');
$d = ler_loja();
$v = vitrine($d);
$cats = [];
foreach ($v['categorias'] as $c) $cats[$c->id] = $c->nome;
$x = fn ($s) => htmlspecialchars((string) $s, ENT_XML1 | ENT_QUOTES, 'UTF-8');
$abs = fn ($s) => preg_match('#^https?://#', (string) $s) ? (string) $s : $base . $s;
$preco = fn (int $c) => number_format($c / 100, 2, '.', '') . ' BRL';

header('Content-Type: application/xml; charset=utf-8');
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>' . "\n";
echo '<title>' . $x($v['config']['nome']) . '</title><link>' . $x($base . '/') . '</link><description>Produtos da ' . $x($v['config']['nome']) . "</description>\n";
foreach ($v['produtos'] as $p) {
    if (!isset($p['preco']) || $p['preco'] === null || empty($p['imagens'][0])) continue;
    $obj = (object) $p;
    $atual = preco_atual($obj);
    $esgotado = ($p['situacao'] ?? '') === 'esgotado' || (!empty($p['gerenciarEstoque']) && isset($p['estoque']) && $p['estoque'] <= 0 && empty($p['permitirEncomenda']));
    $desc = trim(preg_replace('/\s+/u', ' ', ($p['descricao'] ?? '') ?: $p['nome']));
    echo "<item>";
    echo '<g:id>' . $x($p['id']) . '</g:id>';
    echo '<g:title>' . $x(mb_substr($p['nome'], 0, 150)) . '</g:title>';
    echo '<g:description>' . $x(mb_substr($desc, 0, 5000)) . '</g:description>';
    echo '<g:link>' . $x($base . '/produto/' . rawurlencode($p['slug']) . '/') . '</g:link>';
    echo '<g:image_link>' . $x($abs($p['imagens'][0])) . '</g:image_link>';
    foreach (array_slice($p['imagens'], 1, 10) as $img) echo '<g:additional_image_link>' . $x($abs($img)) . '</g:additional_image_link>';
    echo '<g:availability>' . ($esgotado ? 'out_of_stock' : 'in_stock') . '</g:availability>';
    echo '<g:price>' . $preco((int) $p['preco']) . '</g:price>';
    if ($atual !== null && $atual < (int) $p['preco']) echo '<g:sale_price>' . $preco($atual) . '</g:sale_price>';
    echo '<g:condition>new</g:condition>';
    if (!empty($p['marca'])) echo '<g:brand>' . $x($p['marca']) . '</g:brand>';
    echo '<g:identifier_exists>no</g:identifier_exists>';
    $cat = $cats[$p['categorias'][0] ?? ''] ?? '';
    if ($cat !== '') echo '<g:product_type>' . $x($cat) . '</g:product_type>';
    echo "</item>\n";
}
echo "</channel></rss>\n";
