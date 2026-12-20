import { exigirUsuario } from "@/lib/sesion";
import { ListaPorObra } from "./ListaPorObra";
import { MiSemaforo } from "./MiSemaforo";

/** Todas las obras de la constructora, con un color por contratista. El contratista ve solo el suyo. */
export default async function Obras() {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  return sesion.quien.rol === "contratista" ? <MiSemaforo sesion={sesion} /> : <ListaPorObra sesion={sesion} />;
}
