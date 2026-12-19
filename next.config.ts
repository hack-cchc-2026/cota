import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La guía del repositorio es CLAUDE.md: `next dev` no escribe archivos propios en la raíz.
  agentRules: false,
  // Dos sesiones de desarrollo en el mismo computador comparten la cookie de «localhost».
  // Abrir una de ellas en 127.0.0.1 las separa; sin esto `next dev` le niega sus recursos.
  allowedDevOrigins: ["127.0.0.1"],
  experimental: {
    agentUpgrade: false,
    // Un legajo son varios PDF o fotos en un solo envío.
    serverActions: { bodySizeLimit: "40mb" },
  },
};

export default nextConfig;
