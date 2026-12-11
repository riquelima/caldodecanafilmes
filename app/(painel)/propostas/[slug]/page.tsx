import { notFound } from "next/navigation";
import {
  listarEquipamentos,
  listarModelos,
  listarProfissionais,
  obterProposta,
  obterStudio,
} from "@/lib/store";
import { Editor } from "@/components/Editor";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export default async function EditarPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [proposta, studio, profissionais, equipamentos, modelos] = await Promise.all([
    obterProposta(slug),
    obterStudio(),
    listarProfissionais(),
    listarEquipamentos(),
    listarModelos(),
  ]);
  if (!proposta) notFound();
  return (
    <Editor
      proposta={proposta}
      studio={studio}
      profissionais={profissionais}
      equipamentos={equipamentos}
      modelos={modelos}
    />
  );
}
