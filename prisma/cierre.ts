import type { db as Base } from "@/lib/db";
import { encolar } from "@/lib/eventos";

// Pinturas Soto mandó la planilla de noviembre (contenido/obra/cierre-de-noviembre/), donde no está
// Hernán Poblete, y nunca mandó el F30-1. El plazo venció el 10 de diciembre. La planilla va ya leída.
// El reloj solo mira unos días hacia atrás; la demo se carga después, así que se deja el mismo
// evento que habría dejado él, con su misma clave: si ya corrió, no se repite.
const FILAS = [
  { nombre: "Jorge Muñoz Sepúlveda", rut: "11.238.745-5", dias: "21", monto: "$665.000" },
  { nombre: "Carlos Fuentes Araya", rut: "15.326.748-0", dias: "16", monto: "$384.000" },
];
const PLANILLA = `PLANILLA DE COTIZACIONES PREVISIONALES
Documento inventado para la demo. Las empresas, personas y RUT no existen.

Empleador: Pinturas Soto Limitada
RUT del empleador: 77.153.294-2
Período de remuneraciones: noviembre de 2026
Obra o faena: Edificio Torre B

${FILAS.map((f) => `${f.nombre}, RUT ${f.rut}: ${f.dias} días, ${f.monto}`).join("\n")}

Total de trabajadores declarados: 2
Fecha de pago: 9 de diciembre de 2026`;

const CLAVE = "cierre_de_mes:marco-pintura:2026-11";

export async function completarCierre(db: typeof Base): Promise<boolean> {
  const marco = await db.contratoMarco.findUnique({ where: { id: "marco-pintura" }, include: { obra: true } });
  if (!marco || (await db.evento.findUnique({ where: { clave: CLAVE } }))) return false;
  const [retenciones, papeles] = await Promise.all([
    db.propuesta.count({ where: { tipo: "retencion", contratoMarcoId: marco.id } }),
    db.evento.count({ where: { tipo: "cierre_de_mes_recibido", datos: { path: ["contratoMarcoId"], equals: marco.id } } }),
  ]);
  if (retenciones > 0 || papeles > 0) return false;
  const entregada = new Date("2026-12-09T16:20:00-03:00");
  await db.documento.upsert({
    where: { id: "planilla-noviembre-soto" },
    update: {},
    create: {
      id: "planilla-noviembre-soto",
      obraId: marco.obraId,
      contratoMarcoId: marco.id,
      tipo: "planilla_cotizaciones",
      nombre: "Planilla de cotizaciones de noviembre de 2026",
      fecha: new Date("2026-11-01T00:00:00Z"),
      texto: PLANILLA,
      creadoEn: entregada,
      leidoEn: entregada,
      lectura: {
        clase: "planilla_cotizaciones",
        periodo: "2026-11",
        empresa: "Pinturas Soto Limitada",
        empresaRut: "77.153.294-2",
        obra: "Edificio Torre B",
        encabezado: { pagina: 1, texto: "Período de remuneraciones: noviembre de 2026" },
        filas: FILAS.map((f) => ({ ...f, pagina: 1, texto: `${f.nombre}, RUT ${f.rut}: ${f.dias} días, ${f.monto}`, ilegibles: [] })),
        deudas: [],
      },
    },
  });
  await encolar(
    db,
    {
      tipo: "plazo_vencido",
      plazo: "cierre_de_mes",
      obraId: marco.obraId,
      porCuentaDe: { rol: "mandante", empresaId: marco.obra.mandanteId },
      contratoMarcoId: marco.id,
      asignacionId: null,
      fecha: "2026-12-11",
    },
    CLAVE,
  );
  return true;
}
