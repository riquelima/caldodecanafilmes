import type { ReactNode } from "react";
import { exigirSessao } from "@/lib/auth";

export default async function PainelLayout({ children }: { children: ReactNode }) {
  await exigirSessao();
  return <>{children}</>;
}
