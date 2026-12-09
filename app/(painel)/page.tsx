import { obterStudio, listarPropostas } from "@/lib/store";
import { Dashboard } from "@/components/Dashboard";

export const dynamic = "force-dynamic";

export default async function PainelPage({
  searchParams,
}: {
  searchParams: Promise<{ "bem-vindo"?: string }>;
}) {
  const [propostas, studio, sp] = await Promise.all([
    listarPropostas(),
    obterStudio(),
    searchParams,
  ]);
  return <Dashboard propostas={propostas} studio={studio} bemVindo={sp["bem-vindo"] === "1"} />;
}
