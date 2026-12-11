import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Caldo de Cana Filmes",
    short_name: "Caldo de Cana",
    description:
      "Monte, envie e acompanhe as propostas da Caldo de Cana Filmes.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "portrait",
    background_color: "#FBF3E4",
    theme_color: "#FBF3E4",
    lang: "pt-BR",
    shortcuts: [
      {
        name: "Nova proposta",
        short_name: "Nova",
        description: "Criar uma proposta nova",
        url: "/?criar=1",
        icons: [{ src: "/icones/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Equipe",
        short_name: "Equipe",
        description: "Diárias e equipamentos",
        url: "/equipe",
        icons: [{ src: "/icones/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Histórico",
        short_name: "Histórico",
        description: "Todas as propostas por mês",
        url: "/historico",
        icons: [{ src: "/icones/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
    screenshots: [
      {
        src: "/screenshots/painel-390.png",
        sizes: "390x844",
        type: "image/png",
        form_factor: "narrow",
        label: "Painel de propostas",
      },
      {
        src: "/screenshots/editor-390.png",
        sizes: "390x844",
        type: "image/png",
        form_factor: "narrow",
        label: "Editor da proposta",
      },
      {
        src: "/screenshots/equipe-390.png",
        sizes: "390x844",
        type: "image/png",
        form_factor: "narrow",
        label: "Equipe e diárias",
      },
    ],
    icons: [
      { src: "/icones/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icones/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icones/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
