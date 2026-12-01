<?php
/** POST /api/upload?nome= — recebe um arquivo do painel (corpo da requisição = o arquivo) e grava na pasta de dados. */
require __DIR__ . '/_base.php';
exigir_admin();
if (!in_array(metodo(), ['POST', 'PUT'], true)) erro('Método não permitido.', 405);

const LIMITE = 64 * 1024 * 1024; // 64 MB por arquivo (hospedagem compartilhada)
const TIPOS = [
    'jpg' => 'imagem', 'jpeg' => 'imagem', 'png' => 'imagem', 'webp' => 'imagem', 'gif' => 'imagem', 'ico' => 'imagem',
    'mp4' => 'video', 'mov' => 'video', 'webm' => 'video', 'm4v' => 'video',
    'pdf' => 'pdf',
    'doc' => 'arquivo', 'docx' => 'arquivo', 'xls' => 'arquivo', 'xlsx' => 'arquivo', 'ppt' => 'arquivo', 'pptx' => 'arquivo', 'mp3' => 'arquivo', 'm4a' => 'arquivo', 'ogg' => 'arquivo',
];

$original = (string) ($_GET['nome'] ?? 'arquivo');
$ext = strtolower(pathinfo($original, PATHINFO_EXTENSION));
$tipo = TIPOS[$ext] ?? null;
if (!$tipo) erro("Tipo de arquivo não aceito (.$ext). Use foto, vídeo, PDF ou documento.");

$base = substr(preg_replace('/[^\w-]+/', '-', sem_acento(pathinfo($original, PATHINFO_FILENAME))), 0, 50);
$nome = base_convert((string) (int) (microtime(true) * 1000), 10, 36) . '-' . novo_id() . '-' . $base . '.' . $ext;
$destino = pasta_arquivos() . DIRECTORY_SEPARATOR . $nome;

$entrada = fopen('php://input', 'rb');
$saida = fopen($destino, 'wb');
$recebido = 0;
while (!feof($entrada)) {
    $pedaco = fread($entrada, 1 << 20);
    if ($pedaco === false) break;
    $recebido += strlen($pedaco);
    if ($recebido > LIMITE) {
        fclose($saida);
        @unlink($destino);
        erro('Arquivo maior que 64 MB.', 413);
    }
    fwrite($saida, $pedaco);
}
fclose($entrada);
fclose($saida);
if ($recebido === 0) {
    @unlink($destino);
    erro('Arquivo vazio.');
}
// Imagem precisa ser imagem de verdade
if ($tipo === 'imagem' && $ext !== 'ico' && @getimagesize($destino) === false) {
    @unlink($destino);
    erro('O arquivo enviado não é uma imagem válida.');
}
responder(['url' => '/api/arquivo/' . $nome, 'nome' => substr($original, 0, 120), 'tipo' => $tipo, 'tamanho' => $recebido]);
