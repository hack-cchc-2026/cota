import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La guía del repositorio es CLAUDE.md: `next dev` no escribe archivos propios en la raíz.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    // Un legajo son varios PDF o fotos en un solo envío.
    serverActions: { bodySizeLimit: "40mb" },
  },
};

export default nextConfig;
