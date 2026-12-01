"use client";

import { useEffect } from "react";
import { iniciarAppNativo } from "@/lib/app-nativo";

/** Liga os recursos do app Android/iOS quando a loja roda dentro dele (no navegador não faz nada). */
export function AppNativo() {
  useEffect(() => iniciarAppNativo(), []);
  return null;
}
