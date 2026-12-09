import type { ReactNode } from "react";
import { exigirSessao } from "@/lib/auth";
import { Tela } from "@/components/Tela";

export default async function PainelLayout({ children }: { children: ReactNode }) {
  await exigirSessao();
  return (
    <Tela>
      {children}
    </Tela>
  );
}
