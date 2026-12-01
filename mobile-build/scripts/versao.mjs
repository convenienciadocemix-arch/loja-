/**
 * Atualiza a versão do app no Android e no iOS de uma vez.
 *   npm run versao -- 1.1.0     (versionName/MARKETING_VERSION; o número interno sobe +1 sozinho)
 */
import { readFileSync, writeFileSync } from "node:fs";

const nova = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(nova ?? "")) {
  console.error('Use: npm run versao -- 1.1.0');
  process.exit(1);
}
const g = "android/app/build.gradle";
let t = readFileSync(g, "utf8");
const codigo = Number(t.match(/versionCode (\d+)/)[1]) + 1;
t = t.replace(/versionCode \d+/, `versionCode ${codigo}`).replace(/versionName "[^"]*"/, `versionName "${nova}"`);
writeFileSync(g, t);
const p = "ios/App/App.xcodeproj/project.pbxproj";
let x = readFileSync(p, "utf8");
x = x.replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${nova};`).replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${codigo};`);
writeFileSync(p, x);
console.log(`Versão ${nova} (build ${codigo}) no Android e no iOS.`);
