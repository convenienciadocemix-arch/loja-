<?php
/**
 * /sitemap.xml — só URLs canônicas e indexáveis: início, listas, categorias com produtos, produtos publicados e páginas
 * institucionais. <lastmod> só aparece quando é verdadeiro (data em que o produto foi salvo no painel).
 * Fora: carrinho, conta, painel, busca e filtros.
 */
require __DIR__ . '/_base.php';
$base = (https() ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost');
$d = ler_loja();
$salvo = is_file(arquivo_loja());
$v = vitrine($d);
$u = [['/', null], ['/produtos/', null], ['/mais-vendidos/', null]];
$temPromo = false;
foreach ($d->produtos as $p) if (($p->status ?? '') === 'publicado' && em_promocao($p)) { $temPromo = true; break; }
if ($temPromo) $u[] = ['/ofertas/', null];
foreach ($v['categorias'] as $c) {
    foreach ($v['produtos'] as $p) {
        if (in_array($c->id, $p['categorias'] ?? [], true)) { $u[] = ['/categoria/' . rawurlencode($c->slug ?: $c->id) . '/', null]; break; }
    }
}
$alterado = [];
foreach ($d->produtos as $p) $alterado[$p->id] = $p->alterado ?? null;
foreach ($v['produtos'] as $p) {
    $data = $salvo && !empty($alterado[$p['id']]) ? substr((string) $alterado[$p['id']], 0, 10) : null;
    $u[] = ['/produto/' . rawurlencode($p['slug']) . '/', $data];
}
foreach (['/quem-somos/', '/fale-conosco/', '/como-comprar/', '/politica-de-trocas/', '/devolucoes/', '/cancelamentos/', '/politica-de-privacidade/', '/rastrear/'] as $x) $u[] = [$x, null];

header('Content-Type: application/xml; charset=utf-8');
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
foreach ($u as [$loc, $data]) {
    echo '  <url><loc>' . htmlspecialchars($base . $loc, ENT_XML1) . '</loc>' . ($data ? "<lastmod>$data</lastmod>" : '') . "</url>\n";
}
echo "</urlset>\n";
