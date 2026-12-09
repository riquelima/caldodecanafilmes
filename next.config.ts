import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  experimental: {
    serverActions: {
      bodySizeLimit: "4mb",
    },
    // mantém as telas visitadas no cache do navegador: voltar e trocar de
    // menu não faz nova viagem ao servidor
    staleTimes: {
      dynamic: 60,
      static: 300,
    },
  },
};

export default nextConfig;
