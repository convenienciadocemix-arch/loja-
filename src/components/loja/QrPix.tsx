"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

/** QR Code do Pix gerado no navegador a partir do código "copia e cola" que o servidor (PHP) devolve. */
export function QrPix({ codigo, tamanho, className }: { codigo: string; tamanho: number; className?: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let vivo = true;
    QRCode.toDataURL(codigo, { margin: 1, width: 320 }).then((u) => vivo && setSrc(u));
    return () => {
      vivo = false;
    };
  }, [codigo]);
  if (!src) return <span style={{ display: "inline-block", width: tamanho, height: tamanho }} aria-hidden="true" />;
  return <img src={src} alt="QR Code do Pix" width={tamanho} height={tamanho} className={className} />;
}
