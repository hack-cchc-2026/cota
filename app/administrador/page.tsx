import { ContratosYGente } from "@/app/_ui/ContratosYGente";
import { Marco } from "@/app/_ui/Marco";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

export default async function InicioDeAdministrador() {
  const sesion = await exigirUsuario("administrador_obra");
  return (
    <Marco sesion={sesion}>
      <h1 className="text-2xl font-semibold tracking-tight">Tus obras</h1>
      <p className="mt-1 text-stone-600">Cada contratista de tus obras, con su gente y el estado de cada trabajador.</p>
      <ContratosYGente ver={alcance(sesion.quien)} rol={sesion.quien.rol} />
    </Marco>
  );
}
