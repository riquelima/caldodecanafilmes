import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { estaAutenticado, senhaConfigurada } from "@/lib/auth";
import { existePasskey } from "@/lib/store";
import { Tela } from "@/components/Tela";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Entrar · Caldo de Cana Filmes",
};

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await estaAutenticado()) redirect("/");
  const temPasskey = await existePasskey().catch(() => false);
  return (
    <Tela>
      <LoginForm configurado={senhaConfigurada()} temPasskey={temPasskey} />
    </Tela>
  );
}
