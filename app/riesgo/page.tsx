import { Marco } from "@/app/_ui/Marco";
import { Encabezado } from "@/app/_ui/Pagina";
import { db } from "@/lib/db";
import { alcance } from "@/lib/permisos";
import { SUPUESTOS } from "@/lib/reglas/no-retener";
import { exigirUsuario } from "@/lib/sesion";
import { Escenarios, type Contratista } from "./Escenarios";

// Para mirar la pantalla cuando ningún contratista debe nada. Se dice que es un ejemplo.
const EJEMPLO: Contratista = {
  id: "ejemplo",
  nombre: "Ejemplo",
  obra: "datos inventados",
  deuda: 8_100_000,
  decidida: false,
  trabajadores: 8,
  sueldoMensual: SUPUESTOS.sueldoMensual,
  sueldoSupuesto: true,
};

/**
 * Lo que arriesga la constructora si le paga todo a un contratista que debe sueldos o
 * cotizaciones. La conclusión va primero; los escenarios se eligen; la cuenta queda plegada. Solo
 * la ve quien decide las retenciones. De los sueldos se usa el promedio, nunca el de una persona.
 */
export default async function Riesgo({ searchParams }: PageProps<"/riesgo">) {
  const sesion = await exigirUsuario("administrador_obra");
  const ver = alcance(sesion.quien);
  const { contrato } = await searchParams;

  const contratos = await db.contratoMarco.findMany({
    where: ver.contratosMarco,
    orderBy: { creadoEn: "asc" },
    include: {
      obra: { select: { nombre: true } },
      contratista: { select: { razonSocial: true } },
      propuestas: {
        where: {
          AND: [ver.propuestas, { tipo: "retencion", OR: [{ estado: "pendiente" }, { estado: "aprobada", liberadaEn: null }] }],
        },
        select: { estado: true, monto: true },
      },
      // Solo quienes ya tienen aprobado el ingreso: los demás todavía no trabajan en la obra.
      asignaciones: { where: { AND: [ver.asignaciones, { ingreso: "aprobado" }] }, select: { sueldo: true } },
    },
  });

  const conRetencion: Contratista[] = contratos
    .filter(({ propuestas }) => propuestas.length > 0)
    .map(({ id, obra, contratista, propuestas, asignaciones }) => {
      const sueldos = asignaciones.flatMap(({ sueldo }) => (sueldo ? [sueldo] : []));
      return {
        id,
        nombre: contratista.razonSocial,
        obra: obra.nombre,
        deuda: propuestas.reduce((total, { monto }) => total + (monto ?? 0), 0),
        decidida: propuestas.every(({ estado }) => estado === "aprobada"),
        trabajadores: asignaciones.length,
        sueldoMensual: sueldos.length > 0 ? Math.round(sueldos.reduce((a, b) => a + b, 0) / sueldos.length) : SUPUESTOS.sueldoMensual,
        sueldoSupuesto: sueldos.length === 0,
      };
    })
    .sort((a, b) => b.deuda - a.deuda);

  const contratistas = conRetencion.length > 0 ? conRetencion : [EJEMPLO];
  const inicial = contratistas.find(({ id }) => id === contrato)?.id ?? contratistas[0]!.id;

  return (
    <Marco sesion={sesion} lienzo>
      <Encabezado
        titulo="Riesgo de no retener"
        estado={
          conRetencion.length > 0
            ? "Qué puede pasar si la constructora paga todo y el contratista no les paga a sus trabajadores."
            : "Hoy no hay nada que retener. Esto es un ejemplo con datos inventados."
        }
      />
      <Escenarios contratistas={contratistas} inicial={inicial} esEjemplo={conRetencion.length === 0} />
    </Marco>
  );
}
