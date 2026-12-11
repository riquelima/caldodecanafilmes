import Link from "next/link";
import type { Metadata } from "next";
import { listarPasskeys, obterStudio } from "@/lib/store";
import { Ajustes } from "@/components/Ajustes";
import { ArrowLeft } from "@/components/Icons";

export const metadata: Metadata = {
  title: "Ajustes · Caldo de Cana Filmes",
};

export const dynamic = "force-dynamic";

export default async function AjustesPage() {
  const [studio, passkeys] = await Promise.all([obterStudio(), listarPasskeys()]);

  return (
    <>
      <header className="topo topo--simples">
        <Link href="/" className="icone-botao" aria-label="Voltar para as propostas">
          <ArrowLeft size={22} />
        </Link>
        <div className="topo__centro">
          <p>Ajustes</p>
          <span>da produtora</span>
        </div>
        <span style={{ width: 44 }} aria-hidden />
      </header>
      <Ajustes studio={studio} chavePush={process.env.VAPID_PUBLICO || ""} passkeys={passkeys} />
    </>
  );
}
