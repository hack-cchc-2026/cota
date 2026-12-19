import { ContratosYGente } from "@/app/_ui/ContratosYGente";
import { Marco } from "@/app/_ui/Marco";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

export default async function InicioDeContratista() {
  const sesion = await exigirUsuario("contratista");
  return (
    <Marco sesion={sesion}>
      <h1 className="text-2xl font-semibold tracking-tight">Mi gente</h1>
      <p className="mt-1 text-stone-600">Tus contratos marco y tus trabajadores, con el estado de cada uno.</p>
      <ContratosYGente ver={alcance(sesion.quien)} conEnlace />
    </Marco>
  );
}
