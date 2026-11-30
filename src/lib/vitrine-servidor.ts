import "server-only";
import { cache } from "react";
import { lerLoja, vitrine } from "./loja-dados";

/** Vitrine pública lida no servidor (uma vez por requisição), para as páginas já chegarem prontas ao navegador e ao Google. */
export const vitrinePublica = cache(async () => vitrine(await lerLoja()));
