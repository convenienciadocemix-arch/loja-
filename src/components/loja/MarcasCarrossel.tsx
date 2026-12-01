"use client";

import { useState } from "react";

/** Marcas vendidas na loja (logos em public/marcas). Fontes: sites oficiais e Wikimedia Commons. */
const MARCAS = [
  { id: "coca-cola", nome: "Coca-Cola" },
  { id: "pepsi", nome: "Pepsi" },
  { id: "nestle", nome: "Nestlé" },
  { id: "lacta", nome: "Lacta" },
  { id: "garoto", nome: "Garoto" },
  { id: "bubbaloo", nome: "Bubbaloo" },
  { id: "marilan", nome: "Marilan" },
  { id: "keleck", nome: "Keleck" },
  { id: "romanato", nome: "Romanato" },
  { id: "ruffles", nome: "Ruffles" },
  { id: "doritos", nome: "Doritos" },
  { id: "mentos", nome: "Mentos" },
  { id: "trident", nome: "Trident" },
  { id: "arcor", nome: "Arcor" },
  { id: "kibon", nome: "Kibon" },
  { id: "nissin", nome: "Nissin" },
];

/**
 * Faixa de logos das marcas, rodando sem parar, logo acima do cadastro do rodapé (em todas as páginas).
 * As logos ficam em cinza; ao passar o mouse (ou clicar, no celular) aparece a cor original da logo.
 */
export function MarcasCarrossel() {
  const [coloridas, setColoridas] = useState<Set<string>>(new Set());
  const alternar = (id: string) =>
    setColoridas((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  // A lista vai duas vezes na trilha para o giro emendar sem salto
  const itens = [...MARCAS, ...MARCAS];
  return (
    <section className="mc" aria-label="Marcas que você encontra na Doce Mix">
      <div className="max-w-site mc-janela">
        <ul className="mc-trilha">
          {itens.map((m, i) => (
            <li key={`${m.id}-${i}`} aria-hidden={i >= MARCAS.length}>
              <button type="button" className={coloridas.has(m.id) ? "colorida" : undefined} aria-pressed={coloridas.has(m.id)} tabIndex={i >= MARCAS.length ? -1 : 0} onClick={() => alternar(m.id)}>
                <img src={`/marcas/${m.id}.png`} alt={m.nome} loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
