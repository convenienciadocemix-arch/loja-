<?php
/** /sitemap.xml — início, listas, categorias com produtos, produtos e páginas institucionais. */
require __DIR__ . '/_base.php';
$base = (https() ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost');
$v = vitrine(ler_loja());
$u = [['/', 'daily', '1.0'], ['/produtos/', 'daily', '0.9'], ['/ofertas/', 'daily', '0.8'], ['/mais-vendidos/', 'weekly', '0.7'], ['/rastrear/', 'yearly', '0.3']];
foreach ($v['categorias'] as $c) {
    $tem = false;
    foreach ($v['produtos'] as $p) if (in_array($c->id, $p['categorias'] ?? [], true)) { $tem = true; break; }
    if ($tem) $u[] = ['/categoria/' . rawurlencode($c->slug ?: $c->id) . '/', 'weekly', '0.8'];
}
foreach ($v['produtos'] as $p) $u[] = ['/produto/' . rawurlencode($p['slug']) . '/', 'weekly', '0.8'];
foreach (['/quem-somos/', '/fale-conosco/', '/como-comprar/', '/politica-de-trocas/', '/devolucoes/', '/cancelamentos/', '/politica-de-privacidade/'] as $x) $u[] = [$x, 'yearly', '0.4'];
header('Content-Type: application/xml; charset=utf-8');
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
foreach ($u as [$loc, $freq, $prio]) echo '  <url><loc>' . htmlspecialchars($base . $loc, ENT_XML1) . "</loc><changefreq>$freq</changefreq><priority>$prio</priority></url>\n";
echo "</urlset>\n";
