import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { estaAutenticado, senhaConfigurada } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Entrar · Caldo de Cana Filmes",
};

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await estaAutenticado()) redirect("/");
  return <LoginForm configurado={senhaConfigurada()} />;
}
