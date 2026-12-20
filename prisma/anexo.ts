import { VERSION_DE_TEXTOS } from "@/lib/carpeta/textos";
import type { db as Base } from "@/lib/db";

// El anexo que le falta a Mario Rojas (caso 09): su contrato es de otra obra. El borrador queda
// escrito y unido a su hallazgo, como lo deja el agente al revisar el contrato. Inventado.
// Solo completa: si el hallazgo ya se resolvió o ya tiene un arreglo escrito, no toca nada.
export const ANEXO_DE_MARIO = "caso-09-anexo-de-traslado";

const TEXTO = `En Santiago, a 20 de diciembre de 2026, Pinturas Soto Limitada, RUT 77.153.294-2, y Mario Rojas Catalán, cédula de identidad 19.457.632-3, acuerdan modificar el contrato de trabajo de fecha 3 de agosto de 2026 en lo siguiente:

Primero: Lugar de trabajo. Desde el 21 de diciembre de 2026, el Trabajador prestará sus servicios en la obra Edificio Torre B, ubicada en Avenida Los Canelos 1450, comuna de La Florida, Santiago.

Segundo: Función. El Trabajador mantiene su función de maestro pintor.

Tercero: Duración del traslado. El traslado rige hasta el 31 de marzo de 2027, fecha de término de su contrato.

Cuarto: En todo lo no modificado sigue vigente el contrato de trabajo.`;

export async function completarAnexo(db: typeof Base): Promise<boolean> {
  const hallazgo = await db.hallazgo.findFirst({
    where: { asignacionId: "asignacion-09", regla: "lugar_es_la_obra", estado: "abierto", arregloDocumentoId: null },
    include: { asignacion: true },
  });
  if (!hallazgo || (await db.documento.findUnique({ where: { id: ANEXO_DE_MARIO } }))) return false;
  // Ya leyó cómo se usan sus datos; firmar desde el teléfono lo acepta él, en vivo.
  const privacidad = { trabajadorId: hallazgo.asignacion!.trabajadorId, tipo: "privacidad" as const };
  const yaLeyo = await db.consentimiento.findFirst({ where: privacidad });
  await db.$transaction([
    ...(yaLeyo ? [] : [db.consentimiento.create({ data: { ...privacidad, versionTexto: VERSION_DE_TEXTOS } })]),
    db.documento.create({
      data: {
        id: ANEXO_DE_MARIO,
        obraId: "torre-b",
        contratoMarcoId: "marco-pintura",
        asignacionId: "asignacion-09",
        tipo: "anexo",
        origen: "redactado",
        nombre: "Anexo de traslado a Edificio Torre B",
        texto: TEXTO,
      },
    }),
    db.hallazgo.update({ where: { id: hallazgo.id }, data: { arregloDocumentoId: ANEXO_DE_MARIO } }),
  ]);
  return true;
}
