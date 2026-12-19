import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { db } from "@/lib/db";
import { encolar } from "@/lib/eventos";
import { alcance, puede, type Quien } from "@/lib/permisos";
import { fechaEnChile } from "@/lib/reglas/fechas";
import { RechazoDeCaso } from "./decidir";

type Usuario = Extract<Quien, { tipo: "usuario" }>;

const Causales = z.object({ causales: z.array(z.object({ clave: z.string(), nombre: z.string() })) });

/** Las causales que puede elegir el contratista. Las define legal en contenido/legal/desvinculacion.json. */
export function causalesDeDesvinculacion(): { clave: string; nombre: string }[] {
  const archivo = path.join(process.cwd(), "contenido", "legal", "desvinculacion.json");
  return Causales.parse(JSON.parse(readFileSync(archivo, "utf8"))).causales.map(({ clave, nombre }) => ({ clave, nombre }));
}

const HECHOS_MINIMO = 10;
/** Una revisión tarda un par de minutos: mientras tanto no se pide otra de la misma persona. */
const ESPERA_ENTRE_REVISIONES = 10 * 60_000;

/**
 * El contratista dice que quiere desvincular a un trabajador. Aquí no se desvincula a nadie:
 * solo queda el pedido para que el agente revise antes de que se firme nada y devuelva un
 * caso con los riesgos, lo que falta y la carta redactada.
 */
export async function pedirRevisionDeDesvinculacion(
  quien: Usuario,
  asignacionId: string,
  datos: { causal: unknown; fechaTermino: unknown; hechos: unknown },
) {
  if (!puede(quien, "pedir_desvinculacion")) throw new RechazoDeCaso("no_existe");
  const asignacion = await db.asignacion.findFirst({
    where: { AND: [{ id: asignacionId }, alcance(quien).asignaciones] },
    include: { contratoMarco: true },
  });
  if (!asignacion) throw new RechazoDeCaso("no_existe");
  const causal = causalesDeDesvinculacion().find(({ clave }) => clave === datos.causal);
  if (!causal) throw new RechazoDeCaso("falta_causal");
  const fecha = z.iso.date().safeParse(datos.fechaTermino);
  if (!fecha.success || fecha.data < fechaEnChile()) throw new RechazoDeCaso("fecha_de_termino");
  const hechos = typeof datos.hechos === "string" ? datos.hechos.trim().slice(0, 1000) : "";
  if (hechos.length < HECHOS_MINIMO) throw new RechazoDeCaso("faltan_hechos");

  const marco = asignacion.contratoMarco;
  const enCurso = await db.evento.count({
    where: {
      tipo: "revision_de_desvinculacion",
      estado: { in: ["pendiente", "en_proceso"] },
      creadoEn: { gt: new Date(Date.now() - ESPERA_ENTRE_REVISIONES) },
      datos: { path: ["asignacionId"], equals: asignacion.id },
    },
  });
  if (enCurso > 0) throw new RechazoDeCaso("revision_en_curso");

  await db.$transaction(async (tx) => {
    await encolar(tx, {
      tipo: "revision_de_desvinculacion",
      obraId: marco.obraId,
      porCuentaDe: { rol: "contratista", empresaId: marco.contratistaId },
      contratoMarcoId: marco.id,
      asignacionId: asignacion.id,
      causal: causal.clave,
      fechaTermino: fecha.data,
      hechos,
    });
    await tx.bitacora.create({
      data: {
        obraId: marco.obraId,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: "pedir_desvinculacion",
        contratoMarcoId: marco.id,
        asignacionId: asignacion.id,
        entrada: { causal: causal.clave, fechaTermino: fecha.data },
      },
    });
  });
}
