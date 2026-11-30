import { createWriteStream } from "node:fs";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { NextRequest } from "next/server";
import { COOKIE, type Midia, novoId, pastaArquivos, sessaoValida } from "@/lib/dados";

const LIMITE = 500 * 1024 * 1024; // 500 MB por arquivo
const TIPOS: Record<string, Midia["tipo"]> = {
  jpg: "imagem", jpeg: "imagem", png: "imagem", webp: "imagem", gif: "imagem", heic: "imagem", ico: "imagem",
  mp4: "video", mov: "video", webm: "video", m4v: "video", "3gp": "video",
  pdf: "pdf",
  doc: "arquivo", docx: "arquivo", xls: "arquivo", xlsx: "arquivo", ppt: "arquivo", pptx: "arquivo", mp3: "arquivo", m4a: "arquivo", ogg: "arquivo",
};

/**
 * Recebe um arquivo do painel (corpo da requisição = o arquivo) e grava em disco aos pedaços,
 * sem carregar tudo na memória: dá conta de vídeos grandes.
 */
export async function PUT(request: NextRequest) {
  if (!(await sessaoValida(request.cookies.get(COOKIE)?.value))) return Response.json({ erro: "Entre com a senha do painel." }, { status: 401 });
  const original = decodeURIComponent(request.nextUrl.searchParams.get("nome") ?? "arquivo");
  const ext = (original.split(".").pop() ?? "").toLowerCase();
  const tipo = TIPOS[ext];
  if (!tipo) return Response.json({ erro: `Tipo de arquivo não aceito (.${ext}). Use foto, vídeo, PDF ou documento.` }, { status: 400 });
  const tamanho = Number(request.headers.get("content-length") ?? 0);
  if (tamanho > LIMITE) return Response.json({ erro: "Arquivo maior que 500 MB." }, { status: 413 });
  if (!request.body) return Response.json({ erro: "Arquivo vazio." }, { status: 400 });

  const base = original
    .replace(/\.[^.]+$/, "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\w-]+/g, "-")
    .slice(0, 50);
  const nome = `${Date.now().toString(36)}-${novoId()}-${base}.${ext}`;
  const destino = path.join(pastaArquivos(), nome);
  let recebido = 0;
  try {
    const corpo = Readable.fromWeb(request.body as import("node:stream/web").ReadableStream);
    corpo.on("data", (c: Buffer) => {
      recebido += c.length;
      if (recebido > LIMITE) corpo.destroy(new Error("grande demais"));
    });
    await pipeline(corpo, createWriteStream(destino));
  } catch {
    await unlink(destino).catch(() => {});
    return Response.json({ erro: "O envio foi interrompido. Tente de novo." }, { status: 500 });
  }
  const midia: Midia = { url: `/api/arquivo/${nome}`, nome: original.slice(0, 120), tipo, tamanho: recebido };
  return Response.json(midia);
}
