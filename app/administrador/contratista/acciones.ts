"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { alcance, puede } from "@/lib/permisos";
import { formatearRut } from "@/lib/reglas";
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
 * El administrador de obra suma un contratista a su obra: la empresa, la persona que entra por
 * ella y un contrato marco todavía vacío. Las reglas salen después, cuando sube el contrato y
 * el agente lo lee. En la demostración no se manda una invitación: la persona entra desde la
 * pantalla de entrada.
 */
export async function agregarContratista(datos: FormData) {
  const { quien } = await exigirUsuario("administrador_obra");
  let contratoMarcoId: string;
  try {
    if (!puede(quien, "agregar_contratista")) throw new Rechazo("no_existe");
    const obra = await db.obra.findFirst({ where: { AND: [{ id: texto(datos, "obraId") }, alcance(quien).obras] } });
    if (!obra) throw new Rechazo("no_existe");
    const razonSocial = texto(datos, "razonSocial").slice(0, 120);
    if (razonSocial.length < 3) throw new Rechazo("falta_razon_social");
    const rut = formatearRut(texto(datos, "rut"));
    if (!rut) throw new Rechazo("rut_invalido");
    const nombre = texto(datos, "nombre").slice(0, 120);
    if (nombre.length < 5 || !nombre.includes(" ")) throw new Rechazo("falta_nombre");
    const email = texto(datos, "email").toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) throw new Rechazo("correo_invalido");

    contratoMarcoId = await db.$transaction(async (tx) => {
      // Un contratista que ya trabaja con otra obra se reconoce por su RUT y conserva su nombre.
      const existente = await tx.empresa.findUnique({ where: { rut } });
      if (existente && existente.tipo !== "contratista") throw new Rechazo("no_es_contratista");
      const empresa = existente ?? (await tx.empresa.create({ data: { tipo: "contratista", rut, razonSocial } }));

      const usuario = await tx.usuario.findUnique({ where: { email } });
      if (usuario && (usuario.empresaId !== empresa.id || usuario.rol !== "contratista")) throw new Rechazo("correo_en_uso");
      // A una empresa que ya usa la plataforma no se le agrega gente desde afuera: quien lo
      // hiciera quedaría con una cuenta que ve todo lo de ese contratista, en todas sus obras.
      if (!usuario && existente) throw new Rechazo("contratista_existente");
      if (!usuario) await tx.usuario.create({ data: { empresaId: empresa.id, rol: "contratista", nombre, email } });

      const sinContrato = await tx.contratoMarco.findFirst({
        where: { obraId: obra.id, contratistaId: empresa.id, documentos: { none: {} } },
      });
      if (sinContrato) throw new Rechazo("ya_esta");
      const marco = await tx.contratoMarco.create({ data: { obraId: obra.id, contratistaId: empresa.id } });
      await tx.bitacora.create({
        data: {
          obraId: obra.id,
          actor: "persona",
          usuarioId: quien.usuarioId,
          accion: "agregar_contratista",
          contratoMarcoId: marco.id,
          entrada: { contratista: empresa.razonSocial },
        },
      });
      return marco.id;
    });
  } catch (error) {
    if (!(error instanceof Rechazo)) throw error;
    redirect(`/administrador/contratista?falla=${error.falla}`);
  }
  redirect(`/administrador/contrato-marco/${contratoMarcoId}`);
}
