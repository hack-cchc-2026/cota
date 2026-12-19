import { InicioDeObra } from "@/app/_ui/InicioDeObra";
import { exigirUsuario } from "@/lib/sesion";

export default async function InicioDeAdministrador({ searchParams }: PageProps<"/administrador">) {
  const sesion = await exigirUsuario("administrador_obra");
  return <InicioDeObra sesion={sesion} ver={(await searchParams).ver} />;
}
