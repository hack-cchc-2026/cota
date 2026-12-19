import Link from "next/link";
import { ContratosYGente } from "@/app/_ui/ContratosYGente";
import { Marco } from "@/app/_ui/Marco";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

export default async function InicioDeContratista() {
  const sesion = await exigirUsuario("contratista");
  return (
    <Marco sesion={sesion}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Mi gente</h1>
          <p className="mt-1 text-stone-600">Tus contratos marco y tus trabajadores, con el estado de cada uno.</p>
        </div>
        <Link
          href="/contratista/cargar"
          className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700"
        >
          Cargar trabajador
        </Link>
      </div>
      <ContratosYGente ver={alcance(sesion.quien)} rol={sesion.quien.rol} />
    </Marco>
  );
}
