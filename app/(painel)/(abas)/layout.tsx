import type { ReactNode } from "react";
import {
  listarEquipamentos,
  listarProfissionais,
  listarPropostas,
  obterStudio,
} from "@/lib/store";
import { Abas } from "@/components/Abas";

export const dynamic = "force-dynamic";

/**
 * As três telas da navbar vivem juntas neste layout: todas são renderizadas
 * de uma vez (pré-carregadas) e o <Abas /> desliza entre elas. Trocar de aba
 * não recarrega nada, só muda a URL.
 */
export default async function AbasLayout({ children }: { children: ReactNode }) {
  const [propostas, studio, profissionais, equipamentos] = await Promise.all([
    listarPropostas(),
    obterStudio(),
    listarProfissionais(),
    listarEquipamentos(),
  ]);

  return (
    <>
      <Abas
        propostas={propostas}
        studio={studio}
        profissionais={profissionais}
        equipamentos={equipamentos}
      />
      {children}
    </>
  );
}
