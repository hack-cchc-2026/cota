import { z } from "zod";
import { contieneFrase } from "@/lib/reglas";
import type { Quien } from "./index";

/** Lo que hay que saber de un documento para decidir quién abre el archivo. */
export type ArchivoPorAbrir = { tipo: string; origen: string; nombre: string; papel: string | null; lectura: unknown };

const Lectura = z.object({ titulo: z.string().optional(), acredita: z.object({ tipo: z.string() }).optional() });

// `alcance` dice qué filas ve cada uno; esto, si además puede abrir el archivo. La constructora sabe
// que un papel existe y qué concluyó el agente, pero algunos traen datos que no necesita:
// contenido/legal/datos-personales.json. POR CONFIRMAR CON EL ABOGADO.
/** Por qué esta persona no puede abrir el archivo, en una frase para mostrarle; null si puede. */
export function porQueNoSeAbre(quien: Quien, documento: ArchivoPorAbrir): string | null {
  if (quien.tipo === "trabajador" || quien.rol === "contratista") return null;
  const lectura = Lectura.safeParse(documento.lectura).data;
  const nombrado = (frase: string) =>
    [documento.nombre, documento.papel?.replaceAll("_", " "), lectura?.titulo].some((t) => t && contieneFrase(t, frase));

  if (nombrado("antecedentes")) return "Un certificado de antecedentes no es un documento de ingreso y no se muestra.";
  if (lectura?.acredita?.tipo === "examen_altura" || nombrado("examen de altura") || nombrado("examen altura")) {
    return "El examen trae datos de salud. Aquí ves si la persona está apta y hasta cuándo; el archivo lo tiene su empleador.";
  }
  if (lectura?.acredita?.tipo === "permiso_trabajo" || nombrado("permiso de trabajo") || nombrado("permiso trabajo")) {
    return "Aquí ves si la persona está autorizada para trabajar y hasta cuándo; el archivo lo tiene su empleador.";
  }
  // Las planillas traen sueldos y previsión de cada persona: las necesita quien decide una retención.
  const planilla = documento.tipo === "planilla_pago" || documento.tipo === "planilla_cotizaciones";
  if (planilla && quien.tipo === "usuario" && quien.rol !== "administrador_obra") {
    return "La planilla trae sueldos y previsión de cada persona: la abre el administrador de obra. Aquí ves si los días calzan.";
  }
  return null;
}
