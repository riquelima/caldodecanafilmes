import { listarEquipamentos, listarProfissionais } from "@/lib/store";
import { Equipe } from "@/components/Equipe";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Equipe · Caldo de Cana Filmes",
};

export default async function EquipePage() {
  const [profissionais, equipamentos] = await Promise.all([
    listarProfissionais(),
    listarEquipamentos(),
  ]);
  return <Equipe profissionais={profissionais} equipamentos={equipamentos} />;
}
