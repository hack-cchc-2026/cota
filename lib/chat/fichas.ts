import { db } from "@/lib/db";
import { alcance, type Quien } from "@/lib/permisos";
import { ResultadoDeCarpeta } from "@/lib/tipos/carpeta";

type Usuario = Extract<Quien, { tipo: "usuario" }>;
type Enlace = { href: string; nombre: string };

/**
 * Lo que el agente dijo de un trabajador, por partes: su estado, lo que hay que corregir (los
 * hallazgos abiertos, cada uno ya en una frase) y adónde ir a arreglarlo. Con esto el chat lo
 * muestra de un vistazo en vez de un párrafo.
 */
export type RevisionEnElChat = {
  asignacionId: string;
  trabajador: string;
  estado: "apto" | "observado" | "no_apto";
  problemas: string[];
  accion: Enlace;
};

/** El aviso «Ordené su carpeta», por partes: cada persona con su estado y lo que le falta. */
export type CarpetaEnElChat = {
  archivos: number;
  sinAsignar: number;
  personas: { nombre: string; estado: "nuevo" | "listo" | "apto" | "observado" | "no_apto" | "sin_revisar"; detalle: string }[];
  accion: Enlace | null;
};

// Los papeles con el nombre que se dice; un código que no esté aquí se muestra tal cual, sin guiones.
const PAPEL: Record<string, string> = {
  contrato_trabajo: "el contrato de trabajo",
  derecho_a_saber: "el derecho a saber",
  elementos_de_proteccion_personal: "la entrega de EPP",
  reglamento_interno: "el reglamento interno",
  examen_altura: "el examen de altura",
};
const enLista = (cosas: string[]) => (cosas.length <= 1 ? cosas.join("") : `${cosas.slice(0, -1).join(", ")} y ${cosas.at(-1)}`);
const CARPETA = /^carpeta:([^:]+)$/;

/**
 * Las partes de los mensajes del agente que hablan de trabajadores. Solo lee lo que quien mira
 * tiene en su alcance; lo que no está queda sin ficha y el chat muestra el texto como siempre.
 */
export async function fichasDelChat(
  quien: Usuario,
  porAsignacion: Map<string, string>,
  porCarpeta: Map<string, string>,
): Promise<{ revisiones: Map<string, RevisionEnElChat>; carpetas: Map<string, CarpetaEnElChat> }> {
  const ver = alcance(quien);
  const asignacionIds = [...new Set(porAsignacion.values())];
  const carpetaIds = [...new Set(porCarpeta.values())];
  const [asignaciones, hallazgos, carpetas] = await Promise.all([
    asignacionIds.length
      ? db.asignacion.findMany({
          where: { AND: [ver.asignaciones, { id: { in: asignacionIds }, veredicto: { not: null } }] },
          select: { id: true, veredicto: true, trabajador: { select: { nombre: true } } },
        })
      : [],
    asignacionIds.length
      ? db.hallazgo.findMany({
          where: { AND: [ver.hallazgos, { asignacionId: { in: asignacionIds }, estado: "abierto" }] },
          orderBy: { creadoEn: "asc" },
          select: { asignacionId: true, descripcion: true, arregloTipo: true, arregloDocumentoId: true },
        })
      : [],
    carpetaIds.length
      ? db.carpeta.findMany({ where: { AND: [ver.carpetas, { id: { in: carpetaIds } }] }, select: { id: true, resultado: true } })
      : [],
  ]);

  const porTrabajador = new Map<string, RevisionEnElChat>();
  for (const a of asignaciones) {
    const suyos = hallazgos.filter((h) => h.asignacionId === a.id);
    const arreglo = suyos.find((h) => h.arregloDocumentoId);
    porTrabajador.set(a.id, {
      asignacionId: a.id,
      trabajador: a.trabajador.nombre,
      estado: a.veredicto!,
      // Un apto no tiene nada que corregir, aunque quede un hallazgo viejo sin cerrar.
      problemas: a.veredicto === "apto" ? [] : suyos.map((h) => h.descripcion),
      accion:
        a.veredicto !== "apto" && arreglo
          ? {
              href: `/legajo/${a.id}?doc=${arreglo.arregloDocumentoId}`,
              // El anexo lo completa y firma el contratista; la constructora solo lo mira.
              nombre: arreglo.arregloTipo !== "anexo" ? "Ver el arreglo" : quien.rol === "contratista" ? "Completar el anexo" : "Ver el anexo",
            }
          : { href: `/legajo/${a.id}`, nombre: "Ver su legajo" },
    });
  }
  const revisiones = new Map<string, RevisionEnElChat>();
  for (const [mensajeId, asignacionId] of porAsignacion) {
    const revision = porTrabajador.get(asignacionId);
    if (revision) revisiones.set(mensajeId, revision);
  }

  const resumenes = new Map<string, CarpetaEnElChat>();
  for (const c of carpetas) {
    const leido = ResultadoDeCarpeta.safeParse(c.resultado);
    if (!leido.success) continue;
    const { trabajadores, sinAsignar } = leido.data;
    resumenes.set(c.id, {
      archivos: trabajadores.reduce((suma, t) => suma + t.documentos.length, 0) + sinAsignar.length,
      sinAsignar: sinAsignar.length,
      personas: trabajadores.map((t) => ({
        nombre: t.nombre,
        estado: t.esNuevo ? "nuevo" : t.listoParaIngresar ? "listo" : (t.veredicto ?? "sin_revisar"),
        detalle:
          t.faltan.length > 0
            ? `Falta ${enLista(t.faltan.map((p) => PAPEL[p] ?? p.replaceAll("_", " ")))}.`
            : t.vencidos.length > 0
              ? `Tiene ${t.vencidos.length === 1 ? "un papel vencido" : `${t.vencidos.length} papeles vencidos`}.`
              : "Trae todos los papeles de ingreso.",
      })),
      // La pantalla de la carpeta es del contratista.
      accion: quien.rol === "contratista" ? { href: `/contratista/carpeta?carpeta=${c.id}`, nombre: "Ver el avance y confirmar" } : null,
    });
  }
  const carpetasPorMensaje = new Map<string, CarpetaEnElChat>();
  for (const [mensajeId, carpetaId] of porCarpeta) {
    const resumen = resumenes.get(carpetaId);
    if (resumen) carpetasPorMensaje.set(mensajeId, resumen);
  }
  return { revisiones, carpetas: carpetasPorMensaje };
}

/** El id de la carpeta de un aviso «Ordené su carpeta», por su clave; null en cualquier otro aviso. */
export const carpetaDelAviso = (clave: string | null) => (clave ? (CARPETA.exec(clave)?.[1] ?? null) : null);
