/**
 * Depois do `next build` (output: "export"): o navegador pede os segmentos de navegação como
 * `pagina/__next.a.b.__PAGE__.txt`, mas o build grava em `pagina/__next.a/b/__PAGE__.txt`.
 * Num servidor só de arquivos (Hostinger) isso daria 404; aqui criamos a cópia com o nome "achatado".
 */
import { copyFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const out = path.join(process.cwd(), "out");
let n = 0;

function arquivos(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? arquivos(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}

function visitar(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const p = path.join(dir, e.name);
    if (e.name.startsWith("__next.")) {
      for (const f of arquivos(p)) {
        const rel = path.relative(dir, f).split(path.sep).join(".");
        copyFileSync(f, path.join(dir, rel));
        n++;
      }
    } else if (e.name !== "_next") visitar(p);
  }
}

if (!statSync(out, { throwIfNoEntry: false })) {
  console.error('Pasta out/ não encontrada. Rode "next build" antes.');
  process.exit(1);
}
visitar(out);
console.log(`Segmentos achatados: ${n}`);
