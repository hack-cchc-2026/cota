"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adelantarUnDia as adelantar, NoSePuedeAdelantar } from "@/agente/adelantar";
import { aprobarPropuesta, observarCaso, rechazarPropuesta, RechazoDeCaso } from "@/lib/casos/decidir";
import { pedirRevisionDeDesvinculacion } from "@/lib/casos/desvincular";
import { db } from "@/lib/db";
import { encolar } from "@/lib/eventos";
import { fechaEnChile } from "@/lib/reglas/fechas";
import { alcance, puede } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

type Sesion = Awaited<ReturnType<typeof exigirUsuario>>;

async function decidir(casoId: string, cambio: (sesion: Sesion) => Promise<void>): Promise<never> {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  const destino = new URLSearchParams({ caso: casoId });
  try {
    await cambio(sesion);
  } catch (error) {
    if (!(error instanceof RechazoDeCaso)) throw error;
    destino.set("falla", error.falla);
  }
  redirect(`/casos?${destino}`);
}

export async function aprobarCaso(casoId: string) {
  return decidir(casoId, ({ quien, nombre }) => aprobarPropuesta(quien, nombre, casoId));
}

/**
 * El formulario trae `motivo`, que lee solo el lado de quien rechaza, y puede traer
 * `contrapropuesta`, que va para la otra parte.
 */
export async function rechazarCaso(casoId: string, datos: FormData) {
  return decidir(casoId, ({ quien, nombre }) =>
    rechazarPropuesta(quien, nombre, casoId, datos.get("motivo"), datos.get("contrapropuesta")),
  );
}

/** La constructora le deja una observación al contratista dentro del caso. Campo `observacion`. */
export async function observar(casoId: string, datos: FormData) {
  return decidir(casoId, ({ quien, nombre }) => observarCaso(quien, nombre, casoId, datos.get("observacion")));
}

/** Un parte en curso tarda unos minutos: mientras tanto no se pide otro de la misma obra. */
const ESPERA_ENTRE_PARTES = 10 * 60_000;

/**
 * La constructora pide el parte de la mañana sin esperar a las 8:00. Solo deja el evento: el
 * proceso de fondo corre al agente, que abre o actualiza los casos de la obra y deja el parte
 * como aviso. Vuelve a `/casos?parte=pedido`, o con `falla` si no se pudo.
 */
export async function pedirParte(obraId: string) {
  const { quien } = await exigirUsuario("administrador_obra", "administrativo_obra");
  const obra = puede(quien, "pedir_parte")
    ? await db.obra.findFirst({ where: { AND: [{ id: obraId }, alcance(quien).obras] } })
    : null;
  if (!obra) redirect("/casos?falla=no_existe");
  const enCurso = await db.evento.count({
    where: {
      tipo: "parte_de_la_manana",
      obraId: obra.id,
      estado: { in: ["pendiente", "en_proceso"] },
      creadoEn: { gt: new Date(Date.now() - ESPERA_ENTRE_PARTES) },
    },
  });
  if (enCurso > 0) redirect("/casos?falla=parte_en_curso");
  const fecha = fechaEnChile();
  await db.$transaction(async (tx) => {
    await encolar(
      tx,
      { tipo: "parte_de_la_manana", obraId: obra.id, porCuentaDe: { rol: "mandante", empresaId: obra.mandanteId }, fecha },
      `parte:${obra.id}:${fecha}:${Date.now()}`,
    );
    await tx.bitacora.create({
      data: { obraId: obra.id, actor: "persona", usuarioId: quien.usuarioId, accion: "pedir_parte", entrada: { fecha } },
    });
  });
  redirect("/casos?parte=pedido");
}

/**
 * «Quiero desvincular a este trabajador». El formulario trae `causal`, `fechaTermino`
 * (AAAA-MM-DD) y `hechos`. No desvincula: deja el pedido para que el agente revise. Vuelve a
 * `/casos?desvinculacion=pedida`, o al legajo con `falla` si no se pudo.
 */
export async function pedirDesvinculacion(asignacionId: string, datos: FormData) {
  const { quien } = await exigirUsuario("contratista");
  try {
    await pedirRevisionDeDesvinculacion(quien, asignacionId, {
      causal: datos.get("causal"),
      fechaTermino: datos.get("fechaTermino"),
      hechos: datos.get("hechos"),
    });
  } catch (error) {
    if (!(error instanceof RechazoDeCaso)) throw error;
    redirect(`/legajo/${asignacionId}?falla=${error.falla}`);
  }
  redirect("/casos?desvinculacion=pedida");
}

/**
 * Demostración: hace como si hubiera pasado un día en los casos abiertos de la obra, para ver al
 * agente recordar y escalar sin esperar. Vuelve a `/casos?adelantado=<casos>`, o con `falla`.
 */
export async function adelantarUnDia(obraId: string) {
  const { quien } = await exigirUsuario("administrador_obra");
  let casos: number;
  try {
    ({ casos } = await adelantar(quien, obraId));
  } catch (error) {
    if (!(error instanceof NoSePuedeAdelantar)) throw error;
    redirect("/casos?falla=no_se_puede_adelantar");
  }
  revalidatePath("/casos");
  revalidatePath("/");
  redirect(`/casos?adelantado=${casos}`);
}
