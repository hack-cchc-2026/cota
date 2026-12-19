import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La guía del repositorio es CLAUDE.md: `next dev` no escribe archivos propios en la raíz.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
