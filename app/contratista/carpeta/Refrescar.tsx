"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Vuelve a pedir la pantalla cada tanto mientras el agente trabaja, para que el avance se vea solo. */
export function Refrescar({ cada }: { cada: number }) {
  const router = useRouter();
  useEffect(() => {
    const reloj = setInterval(() => router.refresh(), cada);
    return () => clearInterval(reloj);
  }, [router, cada]);
  return null;
}
