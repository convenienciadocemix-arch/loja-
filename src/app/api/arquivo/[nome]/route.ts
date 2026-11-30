import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import type { NextRequest } from "next/server";
import { pastaArquivos } from "@/lib/dados";

const MIME: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", heic: "image/heic", ico: "image/x-icon",
  mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", m4v: "video/mp4", "3gp": "video/3gpp",
  pdf: "application/pdf", mp3: "audio/mpeg", m4a: "audio/mp4", ogg: "audio/ogg",
  doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

/** Entrega um arquivo enviado pelo painel. Aceita pedidos por partes (Range), para o vídeo avançar e voltar. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ nome: string }> }) {
  const nome = path.basename((await params).nome);
  const arquivo = path.join(pastaArquivos(), nome);
  let info;
  try {
    info = await stat(arquivo);
  } catch {
    return new Response("Arquivo não encontrado", { status: 404 });
  }
  const tipo = MIME[(nome.split(".").pop() ?? "").toLowerCase()] ?? "application/octet-stream";
  const cabecalhos = { "Content-Type": tipo, "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=31536000, immutable" };

  const range = request.headers.get("range")?.match(/bytes=(\d*)-(\d*)/);
  if (range) {
    const inicio = range[1] ? Number(range[1]) : 0;
    const fim = range[2] ? Math.min(Number(range[2]), info.size - 1) : info.size - 1;
    if (inicio > fim || inicio >= info.size) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${info.size}` } });
    const corpo = Readable.toWeb(createReadStream(arquivo, { start: inicio, end: fim })) as ReadableStream;
    return new Response(corpo, { status: 206, headers: { ...cabecalhos, "Content-Range": `bytes ${inicio}-${fim}/${info.size}`, "Content-Length": String(fim - inicio + 1) } });
  }
  const corpo = Readable.toWeb(createReadStream(arquivo)) as ReadableStream;
  return new Response(corpo, { headers: { ...cabecalhos, "Content-Length": String(info.size) } });
}
