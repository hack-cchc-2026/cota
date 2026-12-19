import { InicioDeObra } from "@/app/_ui/InicioDeObra";
import { exigirUsuario } from "@/lib/sesion";

export default async function InicioDeAdministrativo() {
  return <InicioDeObra sesion={await exigirUsuario("administrativo_obra")} />;
}
