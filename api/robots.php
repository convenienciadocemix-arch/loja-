<?php
/**
 * /robots.txt — libera o rastreamento das páginas públicas. Carrinho, conta e painel NÃO são bloqueados aqui:
 * essas páginas têm <meta name="robots" content="noindex">, e o Google precisa rastreá-las para ver essa diretiva.
 * Só a API (respostas JSON) fica fora do rastreamento.
 */
$base = ((!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost');
header('Content-Type: text/plain; charset=utf-8');
echo "User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: $base/sitemap.xml\n";
