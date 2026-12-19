import { db } from "@/lib/db";
import { enPlazoDelMarco, esDiaUsable, habilitadosDeLaObra, MarcasDelDia, recibirMarcas, RechazoDelDia } from "@/lib/dia";
import { fechaEnChile } from "@/lib/reglas";
import { alcance } from "@/lib/permisos";
import { claveDeAsistencia, mismaClave } from "@/lib/sesion/firma";

const responder = (estado: number, cuerpo: object) => Response.json(cuerpo, { status: estado });

/** La obra conectada a la que corresponde la clave del pedido, o null. */
async function obraDelPedido(pedido: Request) {
  const obraId = new URL(pedido.url).searchParams.get("obra") ?? "";
  const clave = pedido.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const obra = obraId ? await db.obra.findUnique({ where: { id: obraId } }) : null;
  return obra?.asistenciaConectadaEn && mismaClave(claveDeAsistencia(obra.id, obra.asistenciaConectadaEn), clave) ? obra : null;
}
// La misma respuesta si la obra no existe, no está conectada o la clave es otra.
const sinPermiso = () => responder(401, { error: "La clave no corresponde a una obra conectada." });

/**
 * Lo que pregunta el sistema de acceso antes de abrir la puerta: quiénes tienen hoy el ingreso
 * aprobado en esta obra. Con la misma clave con que manda sus marcas.
 *
 *   GET /api/asistencia?obra=<id>
 *   Authorization: Bearer <clave>
 */
export async function GET(pedido: Request) {
  const obra = await obraDelPedido(pedido);
  if (!obra) return sinPermiso();
  const fecha = fechaEnChile();
  // El sistema de acceso es de la constructora: ve lo que ella ve de esta obra, y nada más.
  const ver = alcance({ tipo: "parte", rol: "mandante", empresaId: obra.mandanteId, obraId: obra.id });
  const habilitados = await habilitadosDeLaObra(ver, obra.id, fecha);
  return Response.json({ fecha, habilitados }, { headers: { "cache-control": "no-store" } });
}

/**
 * Por aquí manda sus marcas el sistema de asistencia de una obra (el torniquete o el reloj),
 * una vez conectado desde la pantalla de asistencia. No hay sesión: se identifica con la clave
 * de la obra en la cabecera Authorization. Solo deja las marcas y el evento; cruzar es del agente.
 *
 *   POST /api/asistencia?obra=<id>
 *   Authorization: Bearer <clave>
 *   { "fecha": "2026-12-18", "marcas": [{ "rut": "15.326.748-0", "nombre": "…", "entrada": "07:53", "salida": "17:41" }] }
 */
export async function POST(pedido: Request) {
  const obra = await obraDelPedido(pedido);
  if (!obra) return sinPermiso();

  const cuerpo = MarcasDelDia.safeParse(await pedido.json().catch(() => null));
  if (!cuerpo.success) {
    return responder(400, { error: "El formato no es el esperado: fecha AAAA-MM-DD y una lista de marcas con rut, nombre, entrada y salida." });
  }
  const marcos = await db.contratoMarco.findMany({ where: { obraId: obra.id } });
  if (!esDiaUsable(cuerpo.data.fecha) || !marcos.some((m) => enPlazoDelMarco(m, cuerpo.data.fecha))) {
    return responder(422, { error: "Ese día no se puede usar: es futuro o está fuera del plazo de los contratos de la obra." });
  }
  try {
    const { marcas } = await recibirMarcas(obra, cuerpo.data, { nombre: "Marcas del sistema de asistencia" });
    return responder(202, { recibidas: marcas });
  } catch (error) {
    if (!(error instanceof RechazoDelDia)) throw error;
    return responder(422, { error: error.message });
  }
}
