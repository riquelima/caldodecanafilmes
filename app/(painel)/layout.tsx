import type { ReactNode } from "react";
import { exigirSessao } from "@/lib/auth";
import { Tela } from "@/components/Tela";
import { NavInferior } from "@/components/NavInferior";
import { IndicadorConexao } from "@/components/IndicadorConexao";
import { Atualizacao } from "@/components/Atualizacao";

export default async function PainelLayout({ children }: { children: ReactNode }) {
  await exigirSessao();
  // a nav fica fora do <Tela> de propósito: a animação de tela não pode
  // interferir no position: fixed dela (no iPhone ela ia parar no fim da página)
  return (
    <>
      <Tela>{children}</Tela>
      <NavInferior />
      <IndicadorConexao />
      <Atualizacao />
    </>
  );
}
