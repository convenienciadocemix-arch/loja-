<?php
/** GET /api/arquivo/<nome> — entrega um arquivo enviado pelo painel (com suporte a Range, para vídeo). */
require __DIR__ . '/_base.php';

const MIME = [
    'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'gif' => 'image/gif', 'ico' => 'image/x-icon',
    'mp4' => 'video/mp4', 'mov' => 'video/quicktime', 'webm' => 'video/webm', 'm4v' => 'video/mp4',
    'pdf' => 'application/pdf', 'mp3' => 'audio/mpeg', 'm4a' => 'audio/mp4', 'ogg' => 'audio/ogg',
    'doc' => 'application/msword', 'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'xls' => 'application/vnd.ms-excel', 'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'ppt' => 'application/vnd.ms-powerpoint', 'pptx' => 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
];

$nome = basename((string) ($_GET['nome'] ?? ''));
$arq = pasta_arquivos() . DIRECTORY_SEPARATOR . $nome;
if ($nome === '' || $nome[0] === '.' || !is_file($arq)) {
    http_response_code(404);
    exit('Arquivo não encontrado');
}
$tam = filesize($arq);
header('Content-Type: ' . (MIME[strtolower(pathinfo($nome, PATHINFO_EXTENSION))] ?? 'application/octet-stream'));
header('Accept-Ranges: bytes');
header('Cache-Control: public, max-age=31536000, immutable');
header('X-Content-Type-Options: nosniff');

$inicio = 0;
$fim = $tam - 1;
if (preg_match('/bytes=(\d*)-(\d*)/', $_SERVER['HTTP_RANGE'] ?? '', $m)) {
    $inicio = $m[1] !== '' ? (int) $m[1] : 0;
    $fim = $m[2] !== '' ? min((int) $m[2], $tam - 1) : $tam - 1;
    if ($inicio > $fim || $inicio >= $tam) {
        http_response_code(416);
        header("Content-Range: bytes */$tam");
        exit;
    }
    http_response_code(206);
    header("Content-Range: bytes $inicio-$fim/$tam");
}
header('Content-Length: ' . ($fim - $inicio + 1));
$f = fopen($arq, 'rb');
fseek($f, $inicio);
$falta = $fim - $inicio + 1;
while ($falta > 0 && !feof($f)) {
    $pedaco = fread($f, (int) min(1 << 20, $falta));
    echo $pedaco;
    $falta -= strlen($pedaco);
}
fclose($f);
