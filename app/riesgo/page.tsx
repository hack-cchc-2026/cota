import { Marco } from "@/app/_ui/Marco";
import Link from "next/link";
import { Encabezado, Vacio } from "@/app/_ui/Pagina";
import { boton } from "@/app/_ui/estilos";
import { db } from "@/lib/db";
import { fuentesDeRetencion, revisionDeFuentes } from "@/lib/fuentes";
import { alcance } from "@/lib/permisos";
import { estadoDePagoEstimado, fechaEnChile, mesAnterior, REGLAS_DEL_MES, type ReglaDelMes } from "@/lib/reglas";
import type { HechosDelMes } from "@/lib/reglas/analisis-de-retencion";
import { sueldoPromedio } from "@/lib/reglas/no-retener";
import { exigirUsuario } from "@/lib/sesion";
import { Escenarios, type Contratista } from "./Escenarios";

/** El mes de un evento del cierre. Al vencer el plazo, el evento trae la fecha y no el mes. */
function periodoDe(evento: { datos: unknown } | null): string | null {
  const datos = evento?.datos as { periodo?: unknown; fecha?: unknown } | null | undefined;
  if (typeof datos?.periodo === "string" && /^\d{4}-\d{2}$/.test(datos.periodo)) return datos.periodo;
  return typeof datos?.fecha === "string" && /^\d{4}-\d{2}-\d{2}/.test(datos.fecha) ? mesAnterior(datos.fecha) : null;
}

const esReglaDelMes = (regla: string): regla is ReglaDelMes => (REGLAS_DEL_MES as readonly string[]).includes(regla);

/** El cálculo lo escribe agente/mes.ts. Si el certificado declara justo ese monto, hay papel; si no, es estimación. */
const estaEnUnPapel = (fundamento: string, monto: number | null) =>
  monto !== null &&
  [...fundamento.matchAll(/que declara el F30-1: \$([\d.]+)/g)].reduce((total, [, cifra]) => total + Number(cifra!.replace(/\./g, "")), 0) === monto;

/**
 * Si se puede retener y por qué: siete criterios con su explicación y sus fuentes, que se abren de a
 * uno. Después, lo que arriesga la constructora si no retiene; la cuenta queda plegada. Solo la ve
 * quien decide las retenciones. De los sueldos se usa el promedio, nunca el de una persona.
 */
export default async function Riesgo({ searchParams }: PageProps<"/riesgo">) {
  const sesion = await exigirUsuario("administrador_obra");
  const ver = alcance(sesion.quien);
  const { contrato } = await searchParams;

  const [revision, contratos] = await Promise.all([revisionDeFuentes(), db.contratoMarco.findMany({
    where: ver.contratosMarco,
    orderBy: { creadoEn: "asc" },
    include: {
      obra: { select: { nombre: true } },
      contratista: { select: { razonSocial: true } },
      propuestas: {
        where: {
          AND: [ver.propuestas, { tipo: "retencion", OR: [{ estado: "pendiente" }, { estado: "aprobada", liberadaEn: null }] }],
        },
        orderBy: { creadaEn: "desc" },
        select: { estado: true, monto: true, fundamento: true, evento: { select: { datos: true } } },
      },
      hallazgos: {
        where: { AND: [ver.hallazgos, { cruce: "practica_pago", estado: "abierto" }] },
        orderBy: { creadoEn: "asc" },
        select: { regla: true, descripcion: true, evento: { select: { datos: true } } },
      },
      // Solo quienes ya tienen aprobado el ingreso: los demás todavía no trabajan en la obra.
      asignaciones: { where: { AND: [ver.asignaciones, { ingreso: "aprobado" }] }, select: { sueldo: true } },
    },
  })]);
  const hoy = fechaEnChile();

  const conRetencion: Contratista[] = contratos
    .filter(({ propuestas }) => propuestas.length > 0)
    .map(({ id, obra, contratista, propuestas, asignaciones, hallazgos, reglas }) => {
      // Primero la que espera una decisión; si no queda ninguna, la última aprobada.
      const propuesta = propuestas.find(({ estado }) => estado === "pendiente") ?? propuestas[0]!;
      const periodo = periodoDe(propuesta.evento);
      const hechos: HechosDelMes = {
        hoy,
        periodo,
        hallazgos: hallazgos.flatMap(({ regla, descripcion, evento }) =>
          esReglaDelMes(regla) && periodoDe(evento) === periodo ? [{ regla, descripcion }] : [],
        ),
        monto: propuesta.monto,
        montoEnUnPapel: estaEnUnPapel(propuesta.fundamento, propuesta.monto),
        contratoPideElCertificado: /F30-1/i.test(JSON.stringify(reglas ?? "")),
        aprobada: propuesta.estado === "aprobada",
      };
      const sueldo = sueldoPromedio(asignaciones.map(({ sueldo }) => sueldo));
      return {
        id,
        nombre: contratista.razonSocial,
        obra: obra.nombre,
        deuda: propuestas.reduce((total, { monto }) => total + (monto ?? 0), 0),
        decidida: propuestas.every(({ estado }) => estado === "aprobada"),
        trabajadores: asignaciones.length,
        sueldoMensual: sueldo.monto,
        sueldoSupuesto: sueldo.supuesto,
        estadoDePago: periodo ? estadoDePagoEstimado(reglas, periodo) : null,
        hechos,
      };
    })
    .sort((a, b) => b.deuda - a.deuda);

  const inicial = conRetencion.find(({ id }) => id === contrato)?.id ?? conRetencion[0]?.id;

  return (
    <Marco sesion={sesion} lienzo>
      <Encabezado
        titulo="Análisis de retención"
        estado={
          inicial
            ? "Si se puede retener, cuánto se arriesga si no se hace y qué han dicho los tribunales."
            : "Todavía no hay una retención que analizar."
        }
      />
      {inicial ? (
        <Escenarios revision={revision} casos={fuentesDeRetencion().casos} contratistas={conRetencion} inicial={inicial} />
      ) : (
        <div className="mt-6 max-w-3xl">
          <Vacio accion={<Link href="/cierre" className={boton("secundario")}>Ir al cierre de mes</Link>}>
            El análisis aparece cuando el agente propone una retención en el cierre de mes de un contratista.
          </Vacio>
        </div>
      )}
    </Marco>
  );
}
