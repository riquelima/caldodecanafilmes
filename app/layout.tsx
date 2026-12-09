import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./doc.css";
import { RegistrarSW } from "@/components/RegistrarSW";

export const metadata: Metadata = {
  title: "Caldo de Cana Filmes · Propostas",
  description:
    "Monte, envie e acompanhe as propostas da Caldo de Cana Filmes.",
  applicationName: "Caldo de Cana",
  appleWebApp: {
    capable: true,
    title: "Caldo de Cana",
    statusBarStyle: "default",
  },
  // o Next 15 gera só o "mobile-web-app-capable"; o iOS (Safari antigo e
  // o web app da tela de início) exige a versão apple para abrir sem a
  // barra do navegador (sem o botão de fechar)
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#FBF2E2",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        {children}
        <RegistrarSW />
      </body>
    </html>
  );
}
