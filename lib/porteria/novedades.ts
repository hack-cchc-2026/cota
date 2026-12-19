import { db } from "@/lib/db";
import { alcance, type Quien } from "@/lib/permisos";
import { horaEnChile } from "@/lib/reglas";
import { MOTIVO } from "./decidir";
import { ordinal } from "./frases";

// Lo que pasó en la portería y le tiene que saltar en la pantalla a quien debe moverse: el
// contratista de la persona y la constructora de la obra. Sale de las consultas del portero, que
// son una por intento; el aviso guardado sigue siendo uno por persona y por día.

/** Cuánto hacia atrás se mira como máximo: lo más viejo ya está en Avisos. */
const VENTANA_MS = 15 * 60 * 1000;

export type Novedad = {
  id: string;
  tipo: "no_entra" | "entro" | "desconocido";
  titulo: string;
  detalle: string;
  hora: string;
  /** Dónde se resuelve, y cómo se llama el botón. */
  enlace: string;
  accion: string;
  creadaEn: string;
};

export async function novedadesDePorteria(quien: Quien, desde: Date, ahora: Date = new Date()): Promise<Novedad[]> {
  if (quien.tipo !== "usuario") return [];
  const esConstructora = quien.rol === "administrador_obra" || quien.rol === "administrativo_obra";
  if (!esConstructora && quien.rol !== "contratista") return [];

  const piso = new Date(Math.max(desde.getTime(), ahora.getTime() - VENTANA_MS));
  const ver = alcance(quien);
  const obras = await db.obra.findMany({ where: ver.obras, select: { id: true, nombre: true } });
  if (obras.length === 0) return [];

  const consultas = await db.consultaPorteria.findMany({
    where: {
      obraId: { in: obras.map((o) => o.id) },
      creadaEn: { gt: piso },
      OR: esConstructora
        ? [{ resultado: "no_autorizado" }, { resultado: "no_registrado" }, { resultado: "autorizado", entro: true }]
        : // Al contratista solo lo de su gente: nunca un RUT desconocido ni la gente de otro.
          [
            { resultado: "no_autorizado", contratistaId: quien.empresaId },
            { resultado: "autorizado", entro: true, contratistaId: quien.empresaId },
          ],
    },
    orderBy: { creadaEn: "asc" },
    take: 20,
  });
  if (consultas.length === 0) return [];

  // Además de la obra, la asignación tiene que estar en su alcance.
  const conAsignacion = [...new Set(consultas.flatMap((c) => (c.asignacionId ? [c.asignacionId] : [])))];
  const visibles = new Set(
    (await db.asignacion.findMany({ where: { AND: [ver.asignaciones, { id: { in: conAsignacion } }] }, select: { id: true } })).map(
      (a) => a.id,
    ),
  );
  const nombreDeObra = new Map(obras.map((o) => [o.id, o.nombre]));

  const novedades: Novedad[] = [];
  for (const c of consultas) {
    const obra = nombreDeObra.get(c.obraId) ?? "la obra";
    const hora = horaEnChile(c.creadaEn);
    const base = { id: c.id, hora, creadaEn: c.creadaEn.toISOString() };

    if (c.resultado === "no_registrado") {
      if (!esConstructora) continue;
      novedades.push({
        ...base,
        tipo: "desconocido",
        titulo: `Llegó a la portería de ${obra} alguien que no está registrado`,
        detalle: `No entró. ${hora}.`,
        enlace: "/alertas",
        accion: "Ver el aviso",
      });
      continue;
    }
    if (!c.asignacionId || !visibles.has(c.asignacionId)) continue;
    const nombre = c.nombre ?? "Una persona";
    // Cuántas veces no pudo entrar hoy, contando esta.
    const intentos = await db.consultaPorteria.count({
      where: { obraId: c.obraId, fecha: c.fecha, asignacionId: c.asignacionId, resultado: "no_autorizado", creadaEn: { lte: c.creadaEn } },
    });

    if (c.resultado === "autorizado") {
      // Solo es noticia si antes no había podido entrar.
      if (intentos === 0) continue;
      novedades.push({
        ...base,
        tipo: "entro",
        titulo: `${nombre} ya entró a ${obra}`,
        detalle: `${hora}.`,
        enlace: `/legajo/${c.asignacionId}`,
        accion: "Ver su legajo",
      });
      continue;
    }

    const faltaAprobar = c.motivo === MOTIVO.falta_aprobar_ingreso;
    novedades.push({
      ...base,
      tipo: "no_entra",
      titulo: `${nombre} está en la portería de ${obra} y no puede entrar: ${c.motivo}`,
      detalle: intentos > 1 ? `${mayuscula(ordinal(intentos))} intento, ${hora}.` : `${hora}.`,
      enlace: `/legajo/${c.asignacionId}`,
      accion: esConstructora
        ? faltaAprobar && quien.rol === "administrativo_obra"
          ? "Aprobar el ingreso"
          : "Ver qué falta"
        : faltaAprobar
          ? "Ver su legajo"
          : "Subir lo que falta",
    });
  }
  return novedades;
}

const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);
