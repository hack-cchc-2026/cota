import { cargarActividad } from "@/app/_ui/Actividad";
import { descargaDeCsv, enCsv } from "@/lib/csv";
import { db } from "@/lib/db";
import { alcance } from "@/lib/permisos";
import { fechaEnChile } from "@/lib/reglas";
import { sesionActual } from "@/lib/sesion";

const momento = new Intl.DateTimeFormat("es-CL", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
  timeZone: "America/Santiago",
});

// La bitácora de las obras de la constructora para descargar: qué hizo el agente, qué decidió
// cada persona y cuándo. Solo la constructora, y queda anotado quién la bajó.
export async function GET() {
  const sesion = await sesionActual();
  if (sesion?.quien.tipo !== "usuario" || sesion.quien.rol === "contratista" || sesion.quien.rol === "portero") {
    return new Response("No existe o no lo puedes ver.", { status: 404 });
  }
  const ver = alcance(sesion.quien);
  const [hechos, obra] = await Promise.all([cargarActividad(ver, 5000), db.obra.findFirst({ where: ver.obras, select: { id: true } })]);
  const fecha = fechaEnChile();
  if (obra) {
    await db.bitacora.create({
      data: { obraId: obra.id, actor: "persona", usuarioId: sesion.quien.usuarioId, accion: "descargar_bitacora", entrada: { fecha } },
    });
  }
  const texto = enCsv([
    ["Bitácora de la obra"],
    [`Al ${fecha}`],
    [],
    ["Cuándo", "Quién", "Qué pasó", "Trabajador", "Pasos del agente"],
    ...hechos.map((hecho) => [
      momento.format(hecho.cuando),
      hecho.autor,
      hecho.resumen,
      hecho.trabajador,
      hecho.pasos.map(({ texto: paso, rechazo }) => (rechazo ? `${paso} (el código lo rechazó: ${rechazo})` : paso)).join(" | "),
    ]),
  ]);
  return descargaDeCsv(texto, `bitacora-${fecha}.csv`);
}
