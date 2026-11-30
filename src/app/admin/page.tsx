import type { Metadata } from "next";
import { PainelLoja } from "@/components/loja/admin/PainelLoja";
import "./loja-admin.css";

export const metadata: Metadata = {
  title: "Painel da loja",
  robots: { index: false, follow: false },
};

export default function AdminLojaPage() {
  return <PainelLoja />;
}
