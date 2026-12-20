"use server";

import { casosParecidos, CasoConcreto, type BusquedaDeCasos } from "@/lib/fuentes";
import { exigirUsuario } from "@/lib/sesion";

/** Busca en el Poder Judicial juicios como el de este contratista. Solo viaja el tipo de caso: ningún dato de la obra ni de personas. */
export async function buscarCasosParecidos(caso: CasoConcreto): Promise<BusquedaDeCasos> {
  await exigirUsuario("administrador_obra");
  return casosParecidos(CasoConcreto.parse(caso));
}
