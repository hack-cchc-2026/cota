import { db } from "@/lib/db";
import { fuentesDeRetencion } from "@/lib/fuentes";
import type { Alcance } from "@/lib/permisos";
import { clausulaDeRetencion, fechaEnChile, REGLAS_DEL_MES, revisarMonto, type Clausula, type ReglaDelMes, type RevisionDelMonto } from "@/lib/reglas";
import type { TipoPropuesta } from "@/prisma/generated/enums";
import { periodoDe, primerDia } from "./index";

type Propuesta = {
  id: string;
  tipo: TipoPropuesta;
  fundamento: string;
  creadaEn: Date;
  contratoMarcoId: string | null;
  asignacionId: string | null;
  contratoMarco: { contratistaId: string; reglas: unknown } | null;
  evento: { tipo: string; datos: unknown } | null;
};

/** De qué papeles sale el monto, para abrirlos. */
export type Origen = { contratoMarcoId: string; periodo: string | null; planilla: string | null; f30: string | null; contrato: string | null };

const MEDIDAS = ["amonestacion", "multa", "retencion"] as const;
const esMedida = (tipo: TipoPropuesta): tipo is (typeof MEDIDAS)[number] => (MEDIDAS as readonly string[]).includes(tipo);

const esReglaDelMes = (regla: string): regla is ReglaDelMes => (REGLAS_DEL_MES as readonly string[]).includes(regla);

/** La ley antes que las sentencias: en la lista van las dos primeras, el resto está en el análisis. */
const fuentesDe = (criterio: string) =>
  fuentesDeRetencion()
    .fuentes.filter(({ criterios, clase }) => clase !== "sentencia" && (criterios as string[]).includes(criterio))
    .slice(0, 2)
    .map(({ nombre, enlace }) => ({ nombre, enlace }));

function clausulaDe(reglas: unknown, tipo: string): Clausula | null {
  if (tipo === "retencion") {
    const leidas = reglas as { datos?: { campo: string; texto: string; pagina: number }[]; condiciones?: Clausula[] } | null;
    return clausulaDeRetencion(leidas && { datos: leidas.datos ?? [], condiciones: leidas.condiciones ?? [] });
  }
  const datos = (reglas as { datos?: { campo: string; texto: string; pagina: number }[] } | null)?.datos;
  const dato = datos?.find((d) => d.campo === "multas");
  return dato?.texto ? { texto: dato.texto, pagina: dato.pagina } : null;
}

/**
 * Lo que respalda cada sanción, revisado ahora: la ley, el contrato y lo que sigue abierto del mes.
 * Se calcula cada vez y no se guarda: si llega un papel, la revisión cambia con él.
 */
export async function revisarMontos(propuestas: Propuesta[], ver: Alcance): Promise<Map<string, RevisionDelMonto & { origen: Origen }>> {
  const suyas = propuestas.filter((p) => esMedida(p.tipo) && p.contratoMarcoId);
  const marcos = [...new Set(suyas.map((p) => p.contratoMarcoId!))];
  if (marcos.length === 0) return new Map();
  const [abiertos, avisos, documentos] = await Promise.all([
    db.hallazgo.findMany({
      where: { AND: [{ contratoMarcoId: { in: marcos }, cruce: "practica_pago", estado: "abierto" }, ver.hallazgos] },
      select: { contratoMarcoId: true, regla: true, descripcion: true, evento: { select: { tipo: true, datos: true } } },
    }),
    db.aviso.findMany({
      where: { AND: [{ contratoMarcoId: { in: marcos }, tipo: { in: ["aviso", "recordatorio"] } }, ver.avisos] },
      select: { contratoMarcoId: true, asignacionId: true, paraEmpresaId: true, creadoEn: true, clave: true, evento: { select: { tipo: true, datos: true } } },
    }),
    db.documento.findMany({
      where: {
        AND: [
          { contratoMarcoId: { in: marcos }, asignacionId: null, tipo: { in: ["contrato_marco", "planilla_cotizaciones", "otro"] } },
          ver.documentos,
        ],
      },
      orderBy: { creadoEn: "desc" },
      select: { id: true, tipo: true, contratoMarcoId: true, fecha: true },
    }),
  ]);
  const hoy = fechaEnChile();

  return new Map(
    suyas.map((p) => {
      const tipo = p.tipo as (typeof MEDIDAS)[number];
      const periodo = tipo === "retencion" ? periodoDe(p.evento) : null;
      const papel = (cual: string, delMes: boolean) =>
        documentos.find(
          (d) =>
            d.contratoMarcoId === p.contratoMarcoId &&
            d.tipo === cual &&
            (!delMes || (periodo !== null && d.fecha?.getTime() === primerDia(periodo).getTime())),
        );
      const revision = revisarMonto({
        tipo,
        fundamento: p.fundamento,
        mes: {
          hoy,
          periodo,
          hallazgos: abiertos.flatMap(({ contratoMarcoId, regla, descripcion, evento }) =>
            contratoMarcoId === p.contratoMarcoId && esReglaDelMes(regla) && periodoDe(evento) === periodo ? [{ regla, descripcion }] : [],
          ),
          contratoPideElCertificado: /F30-1/i.test(JSON.stringify(p.contratoMarco?.reglas ?? "")),
        },
        clausula: clausulaDe(p.contratoMarco?.reglas, tipo),
        // La noticia de otra sanción ya aprobada no es un aviso previo.
        avisosPrevios: avisos.filter(
          (a) =>
            a.contratoMarcoId === p.contratoMarcoId &&
            a.asignacionId === p.asignacionId &&
            a.paraEmpresaId === p.contratoMarco?.contratistaId &&
            a.creadoEn < p.creadaEn &&
            (tipo !== "retencion" || (a.evento !== null && periodoDe(a.evento) === periodo)) &&
            !a.clave?.startsWith("sancion:"),
        ).length,
      }, fuentesDe);
      return [
        p.id,
        {
          ...revision,
          origen: { contratoMarcoId: p.contratoMarcoId!, periodo, planilla: papel("planilla_cotizaciones", true)?.id ?? null, f30: papel("otro", true)?.id ?? null, contrato: papel("contrato_marco", false)?.id ?? null },
        },
      ];
    }),
  );
}
export type RevisionConOrigen = RevisionDelMonto & { origen: Origen };
