import { PAPEL_DE_AUSENCIA } from "@/lib/reglas";

// La hoja impresa de un contrato o un anexo, para firmarlo en papel.

/** Solo estos documentos se imprimen para firmar. */
export const SE_IMPRIME = ["contrato_trabajo", "anexo"] as const;

const TITULO_POR_TIPO: Record<string, string> = {
  contrato_trabajo: "Contrato de trabajo",
  anexo: "Anexo de contrato de trabajo",
};

// Las líneas de firma del texto («Firma del Trabajador: [sin firma]») se cambian por el espacio
// para firmar a mano, que va al final de la hoja.
const LINEA_DE_FIRMA = /^[ \t*_]*firma del (empleador|trabajador)\b.*$/gim;

/** Si se puede imprimir para firmar: un contrato, un anexo o el comprobante de un permiso o una falta. */
export const sePuedeImprimir = ({ tipo, papel }: { tipo: string; papel: string | null }) =>
  (SE_IMPRIME as readonly string[]).includes(tipo) || papel === PAPEL_DE_AUSENCIA;

/** El título y el cuerpo que van en la hoja, sin marcas de título ni líneas de firma. */
export function hojaDe(texto: string, tipo: string): { titulo: string; cuerpo: string } {
  const limpio = texto
    .replaceAll("\r\n", "\n")
    .replace(/^#{1,6} +/gm, "")
    .replace(LINEA_DE_FIRMA, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  const [primera = "", ...resto] = limpio.split("\n");
  // Si el texto ya parte con su título («CONTRATO DE TRABAJO»), no se repite.
  const esTitulo = primera.length > 0 && primera.length <= 60 && primera === primera.toUpperCase() && /\p{L}/u.test(primera);
  if (esTitulo) return { titulo: primera.trim(), cuerpo: resto.join("\n").trim() };
  return { titulo: TITULO_POR_TIPO[tipo] ?? "Documento", cuerpo: limpio };
}
