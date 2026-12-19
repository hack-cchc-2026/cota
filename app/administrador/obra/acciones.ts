"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { colegasDe, puede } from "@/lib/permisos";
import { normalizar } from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";
import type { Falla } from "./fallas";

class Rechazo extends Error {
  constructor(public falla: Falla) {
    super(falla);
  }
}

const texto = (datos: FormData, campo: string) => {
  const valor = datos.get(campo);
  return typeof valor === "string" ? valor.trim().replace(/\s+/g, " ") : "";
};

/**
 * El administrador de obra crea una obra de su constructora y dice quiénes de su empresa
 * trabajan en ella: solo ellos la van a ver. Después se le agregan los contratistas.
 */
export async function crearObra(datos: FormData) {
  const { quien } = await exigirUsuario("administrador_obra");
  let obraId: string;
  try {
    if (!puede(quien, "crear_obra")) throw new Rechazo("no_se_puede");
    const nombre = texto(datos, "nombre").slice(0, 120);
    if (nombre.length < 3) throw new Rechazo("falta_nombre");
    const direccion = texto(datos, "direccion").slice(0, 200) || null;

    const [mias, colegas] = await Promise.all([
      db.obra.findMany({ where: { mandanteId: quien.empresaId }, select: { nombre: true } }),
      // Solo se puede poner en la obra a gente de la propia constructora.
      db.usuario.findMany({
        where: {
          AND: [colegasDe(quien), { id: { in: datos.getAll("colega").filter((valor): valor is string => typeof valor === "string") } }],
        },
        select: { id: true },
      }),
    ]);
    if (mias.some((obra) => normalizar(obra.nombre) === normalizar(nombre))) throw new Rechazo("ya_existe");

    const enLaObra = [...new Set([quien.usuarioId, ...colegas.map(({ id }) => id)])];
    obraId = await db.$transaction(async (tx) => {
      const obra = await tx.obra.create({
        data: { mandanteId: quien.empresaId, nombre, direccion, usuarios: { connect: enLaObra.map((id) => ({ id })) } },
      });
      await tx.bitacora.create({
        data: { obraId: obra.id, actor: "persona", usuarioId: quien.usuarioId, accion: "crear_obra", entrada: { obra: nombre, personas: enLaObra.length } },
      });
      return obra.id;
    });
  } catch (error) {
    if (!(error instanceof Rechazo)) throw error;
    redirect(`/administrador/obra?falla=${error.falla}`);
  }
  redirect(`/administrador/contratista?obra=${encodeURIComponent(obraId)}`);
}
