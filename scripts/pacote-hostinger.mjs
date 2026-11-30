/**
 * Gera hostinger.zip com o conteúdo da pasta out/ (site estático + API em PHP + .htaccess),
 * pronto para extrair dentro do public_html na Hostinger.
 *   npm run build      -> cria out/
 *   npm run pacote     -> cria hostinger.zip
 */
import { execFileSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import path from "node:path";

const raiz = process.cwd();
const out = path.join(raiz, "out");
const zip = path.join(raiz, "hostinger.zip");
for (const f of ["index.html", "loja-inicial.json", ".htaccess", "api/loja.php", "api/_base.php"]) {
  if (!existsSync(path.join(out, f))) {
    console.error(`Falta out/${f}. Rode "npm run build" antes.`);
    process.exit(1);
  }
}
if (existsSync(zip)) rmSync(zip);
// Windows 10+: o tar.exe do sistema grava .zip (inclui o .htaccess). macOS/Linux: zip -r.
if (process.platform === "win32") {
  const tar = path.join(process.env.SystemRoot ?? "C:\Windows", "System32", "tar.exe");
  execFileSync(tar, ["-a", "-c", "-f", zip, "-C", out, "."], { stdio: "inherit" });
} else {
  execFileSync("zip", ["-r", "-q", zip, "."], { cwd: out, stdio: "inherit" });
}
console.log(`Pronto: ${path.relative(raiz, zip)} — extraia o conteúdo dentro do public_html.`);
