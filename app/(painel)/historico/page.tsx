import { obterStudio, listarPropostas } from "@/lib/store";
import { Dashboard } from "@/components/Dashboard";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Histórico · Caldo de Cana Filmes",
};

export default async function HistoricoPage() {
  const [propostas, studio] = await Promise.all([listarPropostas(), obterStudio()]);
  return <Dashboard propostas={propostas} studio={studio} modo="historico" />;
}
