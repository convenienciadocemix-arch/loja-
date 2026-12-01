/**
 * Gera o app Android de produção.
 *   npm run android:apk  -> APK assinado (instalação direta, download pelo site)
 *   npm run android:aab  -> AAB assinado (Google Play)
 * Precisa: JDK 21, Android SDK (Android Studio) e mobile-build/assinatura/keystore.properties. Veja README.md.
 */
import { execSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const tipo = process.argv[2] === "aab" ? "aab" : "apk";
const raiz = process.cwd();
if (!existsSync(path.join(raiz, "assinatura", "keystore.properties"))) {
  console.error("Falta assinatura/keystore.properties (chave de produção). Veja README.md, seção 'Assinatura'.");
  process.exit(1);
}
const gradlew = process.platform === "win32" ? "gradlew.bat" : "./gradlew";
execSync("npx cap sync android", { stdio: "inherit" });
execSync(`${gradlew} ${tipo === "aab" ? "bundleRelease" : "assembleRelease"}`, { cwd: path.join(raiz, "android"), stdio: "inherit" });
const origem = tipo === "aab" ? "android/app/build/outputs/bundle/release/app-release.aab" : "android/app/build/outputs/apk/release/app-release.apk";
mkdirSync(path.join(raiz, "saida"), { recursive: true });
const destino = path.join("saida", tipo === "aab" ? "doce-mix.aab" : "doce-mix.apk");
copyFileSync(path.join(raiz, origem), path.join(raiz, destino));
console.log(`Pronto: mobile-build/${destino.replace(/\\/g, "/")}`);
