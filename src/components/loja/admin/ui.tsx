"use client";

import { useEffect, useId, useState } from "react";
import type { DadosLoja } from "@/lib/loja-tipos";

/* ---------- conversa com o servidor ---------- */

export const API = "/api/loja/admin";

export async function enviar(corpo: Record<string, unknown>): Promise<{ dados?: DadosLoja; r?: unknown; erro?: string }> {
  try {
    const res = await fetch(`${API}/dados`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
    const j = await res.json();
    if (!res.ok) return { erro: j.erro ?? "Não foi possível salvar." };
    return j;
  } catch {
    return { erro: "Sem conexão. Tente de novo." };
  }
}

/** Sobe uma imagem para a pasta de arquivos da loja. */
export async function subirImagem(f: File): Promise<string> {
  const r = await fetch(`/api/upload?nome=${encodeURIComponent(f.name)}`, { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: f });
  const j = await r.json();
  if (!r.ok) throw new Error(j.erro ?? "Falhou o envio.");
  if (j.tipo !== "imagem") throw new Error("Envie uma imagem (JPG, PNG ou WEBP).");
  return j.url as string;
}

/* ---------- endereço interno do painel (#pedidos, #produto/abc…) ---------- */

export function useRota(): [string[], (r: string) => void] {
  const [rota, setRota] = useState<string[]>(["inicio"]);
  useEffect(() => {
    const ler = () => setRota((location.hash.slice(1) || "inicio").split("/").map(decodeURIComponent));
    ler();
    addEventListener("hashchange", ler);
    return () => removeEventListener("hashchange", ler);
  }, []);
  const ir = (r: string) => {
    location.hash = r;
    window.scrollTo({ top: 0 });
  };
  return [rota, ir];
}

/* ---------- valores ---------- */

export const reais = (c: number | null | undefined) => (c === null || c === undefined ? "" : (c / 100).toFixed(2).replace(".", ","));
export const centavos = (t: string): number | null => {
  const s = t.trim().replace(/\s|R\$/g, "");
  if (!s) return null;
  const n = Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s);
  return Number.isFinite(n) ? Math.round(n * 100) : null;
};
export const dataBr = (iso: string, hora = false) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", ...(hora ? { hour: "2-digit", minute: "2-digit" } : {}), timeZone: "America/Sao_Paulo" });

/* ---------- campos ---------- */

export function Campo({ rotulo, ajuda, children, largo }: { rotulo: string; ajuda?: string; children: React.ReactNode; largo?: boolean }) {
  return (
    <label className={`la-campo${largo ? " largo" : ""}`}>
      <span className="la-rotulo">{rotulo}</span>
      {children}
      {ajuda && <small className="la-ajuda">{ajuda}</small>}
    </label>
  );
}

export function Texto({ valor, mudar, ...r }: { valor: string | undefined; mudar: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return <input className="la-input" value={valor ?? ""} onChange={(e) => mudar(e.target.value)} {...r} />;
}

export function Area({ valor, mudar, linhas = 4, ...r }: { valor: string | undefined; mudar: (v: string) => void; linhas?: number } & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange">) {
  return <textarea className="la-input" rows={linhas} value={valor ?? ""} onChange={(e) => mudar(e.target.value)} {...r} />;
}

export function Numero({ valor, mudar, ...r }: { valor: number | null | undefined; mudar: (v: number | null) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <input
      className="la-input"
      type="number"
      inputMode="decimal"
      value={valor ?? ""}
      onChange={(e) => mudar(e.target.value === "" ? null : Number(e.target.value))}
      {...r}
    />
  );
}

/** Valor em reais (o painel guarda em centavos). */
export function Dinheiro({ valor, mudar, placeholder }: { valor: number | null | undefined; mudar: (v: number | null) => void; placeholder?: string }) {
  const [t, setT] = useState(reais(valor));
  const [foco, setFoco] = useState(false);
  const mostrado = foco ? t : reais(valor);
  return (
    <span className="la-dinheiro">
      <span aria-hidden="true">R$</span>
      <input
        className="la-input"
        inputMode="decimal"
        value={mostrado}
        placeholder={placeholder ?? "0,00"}
        onFocus={() => {
          setT(reais(valor));
          setFoco(true);
        }}
        onBlur={() => setFoco(false)}
        onChange={(e) => {
          setT(e.target.value);
          mudar(centavos(e.target.value));
        }}
      />
    </span>
  );
}

export function Escolha<T extends string>({ valor, mudar, opcoes }: { valor: T; mudar: (v: T) => void; opcoes: [T, string][] }) {
  return (
    <select className="la-input" value={valor} onChange={(e) => mudar(e.target.value as T)}>
      {opcoes.map(([v, n]) => (
        <option key={v} value={v}>
          {n}
        </option>
      ))}
    </select>
  );
}

export function Liga({ valor, mudar, rotulo, ajuda }: { valor: boolean; mudar: (v: boolean) => void; rotulo: string; ajuda?: string }) {
  const id = useId();
  return (
    <div className="la-liga">
      <button type="button" role="switch" aria-checked={valor} aria-labelledby={id} onClick={() => mudar(!valor)}>
        <span />
      </button>
      <span>
        <span id={id} className="la-liga-rotulo">
          {rotulo}
        </span>
        {ajuda && <small className="la-ajuda">{ajuda}</small>}
      </span>
    </div>
  );
}

/** Lista de marcar (categorias, estados…). */
export function Marcar({ valores, mudar, opcoes }: { valores: string[]; mudar: (v: string[]) => void; opcoes: [string, string][] }) {
  return (
    <div className="la-marcar">
      {opcoes.map(([v, n]) => (
        <label key={v}>
          <input type="checkbox" checked={valores.includes(v)} onChange={(e) => mudar(e.target.checked ? [...valores, v] : valores.filter((x) => x !== v))} />
          {n}
        </label>
      ))}
    </div>
  );
}

/** Campo de etiquetas: digita e aperta Enter ou vírgula. */
export function Etiquetas({ valores, mudar, sugestoes = [], placeholder }: { valores: string[]; mudar: (v: string[]) => void; sugestoes?: string[]; placeholder?: string }) {
  const [t, setT] = useState("");
  const lista = useId();
  const add = (v: string) => {
    const x = v.trim();
    if (x && !valores.includes(x)) mudar([...valores, x]);
    setT("");
  };
  return (
    <div className="la-etiquetas">
      {valores.map((v) => (
        <span key={v} className="la-etiqueta">
          {v}
          <button type="button" aria-label={`Tirar ${v}`} onClick={() => mudar(valores.filter((x) => x !== v))}>
            ×
          </button>
        </span>
      ))}
      <input
        className="la-input"
        list={lista}
        value={t}
        placeholder={placeholder ?? "Digite e aperte Enter"}
        onChange={(e) => (e.target.value.endsWith(",") ? add(e.target.value.slice(0, -1)) : setT(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add(t);
          }
        }}
        onBlur={() => t && add(t)}
      />
      <datalist id={lista}>
        {sugestoes.filter((s) => !valores.includes(s)).map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
    </div>
  );
}

export function Caixa({ titulo, children, acoes, className = "" }: { titulo?: React.ReactNode; children: React.ReactNode; acoes?: React.ReactNode; className?: string }) {
  return (
    <section className={`la-caixa ${className}`}>
      {(titulo || acoes) && (
        <header className="la-caixa-cab">
          {titulo && (typeof titulo === "string" ? <h3>{titulo}</h3> : <div className="la-caixa-titulo">{titulo}</div>)}
          {acoes}
        </header>
      )}
      <div className="la-caixa-corpo">{children}</div>
    </section>
  );
}

export function Selo({ cor, children }: { cor: string; children: React.ReactNode }) {
  return (
    <span className="la-selo" style={{ "--selo": cor } as React.CSSProperties}>
      {children}
    </span>
  );
}

export function Vazio({ titulo, texto, acao }: { titulo: string; texto: string; acao?: React.ReactNode }) {
  return (
    <div className="la-vazio">
      <h3>{titulo}</h3>
      <p>{texto}</p>
      {acao}
    </div>
  );
}
