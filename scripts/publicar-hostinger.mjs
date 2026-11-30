/**
 * Publica o site pronto (pasta out/) no branch "hostinger" do GitHub, que o Git do hPanel copia para o public_html.
 *   npm run publicar   (roda o build antes)
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const raiz = process.cwd();
const out = path.join(raiz, "out");
if (!existsSync(path.join(out, "index.html"))) {
  console.error('Pasta out/ não encontrada. Rode "npm run build" antes.');
  process.exit(1);
}
const git = (args, cwd) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
const remoto = git(["remote", "get-url", "origin"], raiz);
const versao = git(["rev-parse", "--short", "HEAD"], raiz);
const dir = mkdtempSync(path.join(tmpdir(), "loja-deploy-"));
try {
  cpSync(out, dir, { recursive: true });
  git(["init", "-q", "-b", "hostinger"], dir);
  git(["config", "core.autocrlf", "false"], dir);
  git(["add", "-A"], dir);
  git(["commit", "-q", "-m", `Site pronto para a Hostinger (gerado de main ${versao})`], dir);
  execFileSync("git", ["push", "-f", remoto, "hostinger"], { cwd: dir, stdio: "inherit" });
  console.log("Branch hostinger atualizado. No hPanel > Git, clique em Implantar (ou aguarde a implantação automática).");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
