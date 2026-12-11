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
  // o Next 15 gera só o "mobile-web-app-capable"; o iOS exige a versão
  // apple para abrir sem a barra do navegador (sem o botão de fechar)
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

// telas de abertura do iOS (uma por aparelho): sem elas, o iPhone mostra
// um flash branco quando o web app é aberto da tela de início
const SPLASH_IOS = [
  { media: "(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3)", href: "/splash/iphone-1290x2796.png" },
  { media: "(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3)", href: "/splash/iphone-1179x2556.png" },
  { media: "(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3)", href: "/splash/iphone-1179x2556.png" },
  { media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 3)", href: "/splash/iphone-1242x2688.png" },
  { media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2)", href: "/splash/iphone-828x1792.png" },
  { media: "(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3)", href: "/splash/iphone-1125x2436.png" },
  { media: "(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2)", href: "/splash/iphone-750x1334.png" },
  { media: "(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2)", href: "/splash/ipad-2048x2732.png" },
  { media: "(device-width: 834px) and (device-height: 1194px) and (-webkit-device-pixel-ratio: 2)", href: "/splash/ipad-1668x2388.png" },
];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        {SPLASH_IOS.map((item) => (
          <link
            key={item.href + item.media}
            rel="apple-touch-startup-image"
            media={item.media}
            href={item.href}
          />
        ))}
      </head>
      <body>
        {children}
        <RegistrarSW />
      </body>
    </html>
  );
}
