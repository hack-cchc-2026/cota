import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import "./globals.css";

const fuente = localFont({
  src: "./_ui/fuentes/instrument-sans.woff2",
  variable: "--fuente",
  weight: "400 700",
  display: "swap",
});

export const metadata: Metadata = {
  title: "La plataforma",
  description:
    "Mantiene coherente la cadena mandante, contratista y trabajador de una obra.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={fuente.variable}>
      <body className="min-h-dvh font-sans antialiased">{children}</body>
    </html>
  );
}
