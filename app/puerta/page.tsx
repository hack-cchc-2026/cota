import { hoyEnChile } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Encabezado } from "@/app/_ui/Pagina";
import { exigirUsuario } from "@/lib/sesion";
import { Consulta } from "./Consulta";

/** La pregunta de la puerta: con un RUT, si esa persona puede entrar hoy y por qué no. Solo lectura. */
export default async function Puerta() {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra");
  return (
    <Marco sesion={sesion}>
      <Encabezado
        volver={{ href: "/asistencia", nombre: "Asistencia" }}
        titulo="¿Puede entrar hoy?"
        estado={`Escribe el RUT o el nombre de quien está en la puerta. Hoy es ${hoyEnChile()}.`}
      />
      <Consulta />
    </Marco>
  );
}
