import { InicioDeObra } from "@/app/_ui/InicioDeObra";
import { exigirUsuario } from "@/lib/sesion";

export default async function InicioDeAdministrativo({ searchParams }: PageProps<"/administrativo">) {
  const sesion = await exigirUsuario("administrativo_obra");
  return <InicioDeObra sesion={sesion} ver={(await searchParams).ver} />;
}
