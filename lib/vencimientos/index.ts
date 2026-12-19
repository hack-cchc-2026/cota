import { db } from "@/lib/db";
import type { Alcance } from "@/lib/permisos";
import { fechaEnChile } from "@/lib/reglas";
import { diasHasta, vigenciasDelLegajo, type ClaseDeVencimiento } from "./vigencias";

export * from "./vigencias";

export type Vencimiento = {
  clave: string;
  clase: ClaseDeVencimiento;
  /** El trabajador, o la faena cuando es el contrato marco. */
  quien: string;
  contratista: string;
  obra: string;
  /** AAAA-MM-DD */
  fecha: string;
  /** Días que faltan desde hoy. Negativo si ya venció. */
  dias: number;
  asignacionId: string | null;
  contratoMarcoId: string;
};

/**
 * Lo que vence en lo que se alcanza a ver: el contrato marco, el contrato de cada trabajador y
 * los papeles con vigencia (examen de altura, permiso de trabajo). Primero lo que vence antes.
 * No avisa ni decide nada: los recordatorios son del agente.
 */
export async function vencimientos(ver: Alcance, hoy: string = fechaEnChile()): Promise<Vencimiento[]> {
  const [marcos, asignaciones] = await Promise.all([
    db.contratoMarco.findMany({
      where: { AND: [ver.contratosMarco, { fechaTermino: { not: null } }] },
      include: { obra: { select: { nombre: true } }, contratista: { select: { razonSocial: true } } },
    }),
    db.asignacion.findMany({
      where: { AND: [ver.asignaciones, { ingreso: { not: "rechazado" } }] },
      include: {
        trabajador: { select: { nombre: true } },
        contratoMarco: { include: { obra: { select: { nombre: true } }, contratista: { select: { razonSocial: true } } } },
        documentos: {
          where: { AND: [ver.documentos, { origen: "subido", leidoEn: { not: null } }] },
          orderBy: { creadoEn: "desc" },
          select: { id: true, tipo: true, lectura: true },
        },
      },
    }),
  ]);

  const lista: Vencimiento[] = marcos.map((marco) => {
    const fecha = marco.fechaTermino!.toISOString().slice(0, 10);
    return {
      clave: marco.id,
      clase: "contrato_marco",
      quien: marco.faena ?? "Contrato marco",
      contratista: marco.contratista.razonSocial,
      obra: marco.obra.nombre,
      fecha,
      dias: diasHasta(fecha, hoy),
      asignacionId: null,
      contratoMarcoId: marco.id,
    };
  });
  for (const asignacion of asignaciones) {
    for (const { clase, fecha, documentoId } of vigenciasDelLegajo(asignacion.documentos)) {
      lista.push({
        clave: documentoId,
        clase,
        quien: asignacion.trabajador.nombre,
        contratista: asignacion.contratoMarco.contratista.razonSocial,
        obra: asignacion.contratoMarco.obra.nombre,
        fecha,
        dias: diasHasta(fecha, hoy),
        asignacionId: asignacion.id,
        contratoMarcoId: asignacion.contratoMarcoId,
      });
    }
  }
  return lista.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.quien.localeCompare(b.quien, "es"));
}
