import { MiLista } from "@/app/administrador/MiLista";
import { exigirUsuario } from "@/lib/sesion";

export default async function InicioDeAdministrativo() {
  return <MiLista sesion={await exigirUsuario("administrativo_obra")} />;
}
