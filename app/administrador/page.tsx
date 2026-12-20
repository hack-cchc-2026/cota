import { exigirUsuario } from "@/lib/sesion";
import { MiLista } from "./MiLista";

export default async function InicioDeAdministrador() {
  return <MiLista sesion={await exigirUsuario("administrador_obra")} />;
}
