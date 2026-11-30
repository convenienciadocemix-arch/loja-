<?php
/** /robots.txt — tudo liberado, menos o painel, a API e as páginas pessoais. */
$base = ((!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost');
header('Content-Type: text/plain; charset=utf-8');
echo "User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nDisallow: /carrinho\nDisallow: /conta\n\nSitemap: $base/sitemap.xml\n";
