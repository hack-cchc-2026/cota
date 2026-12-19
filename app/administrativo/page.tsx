import { ContratosYGente } from "@/app/_ui/ContratosYGente";
import { Marco } from "@/app/_ui/Marco";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

export default async function InicioDeAdministrativo() {
  const sesion = await exigirUsuario("administrativo_obra");
  return (
    <Marco sesion={sesion}>
      <h1 className="text-2xl font-semibold tracking-tight">Ingresos de la obra</h1>
      <p className="mt-1 text-stone-600">Los trabajadores de cada contratista, con el veredicto ya puesto.</p>
      <ContratosYGente ver={alcance(sesion.quien)} rol={sesion.quien.rol} />
    </Marco>
  );
}
