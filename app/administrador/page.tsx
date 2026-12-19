import { InicioDeObra } from "@/app/_ui/InicioDeObra";
import { exigirUsuario } from "@/lib/sesion";

export default async function InicioDeAdministrador() {
  return <InicioDeObra sesion={await exigirUsuario("administrador_obra")} />;
}
