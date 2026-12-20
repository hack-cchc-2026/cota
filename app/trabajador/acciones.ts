"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { abrir, borrar, guardar } from "@/lib/almacen";
import { justificadas } from "@/lib/ausencias";
import { AFP, RechazoDeLaCarpeta, SALUD, TIPOS_DE_CONSENTIMIENTO, TIPOS_DE_CUENTA, VERSION_DE_TEXTOS } from "@/lib/carpeta";
import { db } from "@/lib/db";
import { encolar } from "@/lib/eventos";
import { guardarAvisoAnterior } from "@/lib/constancia";
import { alcance } from "@/lib/permisos";
import { comoDia, enPlazoDelMarco, esDiaUsable } from "@/lib/dia";
import { AusenciaGuardada, avisarAcuerdo, cubre, fechaEnChile, fechaLarga, formatearRut, PAPEL_DE_AUSENCIA } from "@/lib/reglas";
import { exigirTrabajador } from "@/lib/sesion";
import type { Prisma } from "@/prisma/generated/client";
import type { TipoConsentimiento } from "@/prisma/generated/enums";

const texto = (datos: FormData, campo: string) => {
  const valor = datos.get(campo);
  return typeof valor === "string" ? valor.trim() : "";
};

/** Corre el cambio y vuelve a la pantalla; si no se puede, vuelve con el motivo. */
async function conRechazo(vuelta: string, cambio: () => Promise<void>, alTerminar = vuelta): Promise<never> {
  try {
    await cambio();
  } catch (error) {
    if (!(error instanceof RechazoDeLaCarpeta)) throw error;
    redirect(`${vuelta}${vuelta.includes("?") ? "&" : "?"}falla=${error.falla}`);
  }
  redirect(alTerminar);
}

const dia = (momento: Date) =>
  new Intl.DateTimeFormat("es-CL", { dateStyle: "long", timeStyle: "short", timeZone: "America/Santiago" }).format(momento);

/** Desde dónde se hizo: queda junto a cada aceptación y cada firma. */
async function evidencia() {
  const cabeceras = await headers();
  return {
    direccion: cabeceras.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    navegador: cabeceras.get("user-agent"),
  };
}

/**
 * Le deja un aviso a su empleador sobre algo que hizo el trabajador. Con la misma clave no se
 * repite: si vuelve a pasar, se actualiza y queda otra vez por leer, y lo que decía queda en la
 * bitácora.
 */
async function avisarAlEmpleador(
  tx: Prisma.TransactionClient,
  asignacion: { id: string; trabajadorId: string; contratoMarcoId: string; contratoMarco: { obraId: string; contratistaId: string } },
  aviso: { asunto: string; texto: string; clave: string },
) {
  const datos = {
    tipo: "aviso" as const,
    obraId: asignacion.contratoMarco.obraId,
    contratoMarcoId: asignacion.contratoMarcoId,
    asignacionId: asignacion.id,
    paraEmpresaId: asignacion.contratoMarco.contratistaId,
    asunto: aviso.asunto,
    texto: aviso.texto,
  };
  await guardarAvisoAnterior(tx, aviso.clave, asignacion);
  await tx.aviso.upsert({
    where: { clave: aviso.clave },
    update: { asunto: datos.asunto, texto: datos.texto, leidoEn: null },
    create: { ...datos, clave: aviso.clave },
  });
}

/** La obra donde anotar algo del trabajador en la bitácora: la de su primera asignación. */
async function suAsignacion(trabajadorId: string) {
  return db.asignacion.findFirst({
    where: { trabajadorId },
    orderBy: { creadaEn: "asc" },
    include: { contratoMarco: true, solicitud: true },
  });
}

/**
 * El trabajador acepta una cosa: firmar desde el teléfono o el uso de sus datos. Cada una es
 * una fila aparte, con la versión del texto que leyó.
 */
export async function aceptar(tipo: TipoConsentimiento, desde: "bienvenida" | "firmar" = "bienvenida") {
  const { quien } = await exigirTrabajador();
  await conRechazo(desde === "firmar" ? "/trabajador/firmar" : "/trabajador/bienvenida", async () => {
    if (!TIPOS_DE_CONSENTIMIENTO.includes(tipo)) throw new RechazoDeLaCarpeta("no_existe");
    const { trabajadorId } = quien;
    const asignacion = await suAsignacion(trabajadorId);
    const yaAcepto = await db.consentimiento.findFirst({ where: { trabajadorId, tipo, versionTexto: VERSION_DE_TEXTOS } });
    if (yaAcepto) return;
    await db.$transaction(async (tx) => {
      await tx.consentimiento.create({
        data: {
          trabajadorId,
          tipo,
          versionTexto: VERSION_DE_TEXTOS,
          solicitudId: asignacion?.solicitud?.id,
          evidencia: await evidencia(),
        },
      });
      // Aceptar la firma en el teléfono es elegirla; quien no acepta firma en papel.
      if (tipo === "firma_electronica" && asignacion?.solicitud) {
        await tx.solicitud.update({ where: { id: asignacion.solicitud.id }, data: { modalidadFirma: "electronica" } });
      }
      if (asignacion) {
        await tx.bitacora.create({
          data: {
            obraId: asignacion.contratoMarco.obraId,
            actor: "trabajador",
            trabajadorId,
            accion: "aceptar_consentimiento",
            contratoMarcoId: asignacion.contratoMarcoId,
            asignacionId: asignacion.id,
            entrada: { tipo, version: VERSION_DE_TEXTOS },
          },
        });
      }
    });
  });
}

/** Prefiere firmar en papel: queda anotado para su empleador. */
export async function firmarEnPapel() {
  const { quien } = await exigirTrabajador();
  await conRechazo("/trabajador/bienvenida", async () => {
    const asignacion = await suAsignacion(quien.trabajadorId);
    if (!asignacion?.solicitud) return;
    await db.solicitud.update({ where: { id: asignacion.solicitud.id }, data: { modalidadFirma: "papel" } });
  });
}

/** Lo mínimo de la solicitud: RUT y cómo avisarle. Previsión, salud y banco no van aquí. */
export async function guardarDatos(datos: FormData) {
  const { quien } = await exigirTrabajador();
  await conRechazo("/trabajador/datos", async () => {
    const { trabajadorId } = quien;
    const trabajador = await db.trabajador.findUniqueOrThrow({ where: { id: trabajadorId } });
    // El RUT que ya salió de un contrato leído no se cambia desde aquí.
    const rut = trabajador.rut ?? formatearRut(texto(datos, "rut"));
    if (!rut) throw new RechazoDeLaCarpeta("rut_invalido");
    const telefono = texto(datos, "telefono").slice(0, 30) || null;
    const email = texto(datos, "email").toLowerCase().slice(0, 120) || null;
    if (!telefono && !email) throw new RechazoDeLaCarpeta("falta_contacto");
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new RechazoDeLaCarpeta("correo_invalido");

    const repetido = await db.trabajador.findFirst({
      where: { contratistaId: trabajador.contratistaId, rut, id: { not: trabajadorId } },
    });
    if (repetido) throw new RechazoDeLaCarpeta("rut_repetido");

    const asignacion = await suAsignacion(trabajadorId);
    await db.$transaction(async (tx) => {
      await tx.trabajador.update({ where: { id: trabajadorId }, data: { rut, telefono, email } });
      if (asignacion?.solicitud?.estado === "invitada") {
        await tx.solicitud.update({
          where: { id: asignacion.solicitud.id },
          data: { estado: "enviada", enviadaEn: new Date() },
        });
        await avisarAlEmpleador(tx, asignacion, {
          asunto: `${trabajador.nombre} mandó su solicitud`,
          texto: `${trabajador.nombre} completó sus datos desde el enlace que le pasaste. Revisa su solicitud y respóndela en «Cargar trabajador».`,
          clave: `solicitud-enviada:${asignacion.solicitud.id}`,
        });
      }
      if (asignacion) {
        await tx.bitacora.create({
          data: {
            obraId: asignacion.contratoMarco.obraId,
            actor: "trabajador",
            trabajadorId,
            accion: "enviar_solicitud",
            contratoMarcoId: asignacion.contratoMarcoId,
            asignacionId: asignacion.id,
          },
        });
      }
    });
    // Con los datos guardados vuelve a su carpeta, donde ve el paso como hecho y el que sigue.
  }, "/trabajador");
}

/**
 * Lo que se pide recién al contratar: previsión, salud y dónde se le paga. Lo ve su empleador
 * y nadie más; en la bitácora queda que los guardó, no los datos.
 */
export async function guardarContratacion(datos: FormData) {
  const { quien } = await exigirTrabajador();
  await conRechazo("/trabajador/contratacion", async () => {
    const { trabajadorId } = quien;
    const asignacion = await suAsignacion(trabajadorId);
    if (!asignacion) throw new RechazoDeLaCarpeta("no_existe");
    if (asignacion.solicitud && asignacion.solicitud.estado !== "aceptada") throw new RechazoDeLaCarpeta("aun_no");

    const elegido = <T extends string>(campo: string, opciones: readonly T[]) =>
      opciones.find((opcion) => opcion === texto(datos, campo)) ?? null;
    const afp = elegido("afp", AFP);
    const sistema = elegido("salud", SALUD);
    if (!afp || !sistema) throw new RechazoDeLaCarpeta("falta_prevision");
    const isapre = texto(datos, "isapre").slice(0, 60);
    const salud = sistema === "Isapre" && isapre ? `Isapre ${isapre}` : sistema;
    const numeroCuenta = texto(datos, "numeroCuenta").replace(/[\s.-]/g, "");
    if (numeroCuenta && !/^\d{4,20}$/.test(numeroCuenta)) throw new RechazoDeLaCarpeta("cuenta_invalida");
    const cuenta = {
      banco: texto(datos, "banco").slice(0, 60) || null,
      tipoCuenta: elegido("tipoCuenta", TIPOS_DE_CUENTA),
      numeroCuenta: numeroCuenta || null,
    };

    await db.$transaction([
      db.datosContratacion.upsert({
        where: { trabajadorId },
        update: { afp, salud, ...cuenta },
        create: { trabajadorId, afp, salud, ...cuenta },
      }),
      db.bitacora.create({
        data: {
          obraId: asignacion.contratoMarco.obraId,
          actor: "trabajador",
          trabajadorId,
          accion: "guardar_datos_de_contratacion",
          contratoMarcoId: asignacion.contratoMarcoId,
          asignacionId: asignacion.id,
        },
      }),
    ]);
  }, "/trabajador");
}

/**
 * El trabajador firma un documento que su empleador le envió. En la demostración la firma es
 * simulada: queda la huella del contenido, la hora y desde dónde, pero no es una firma
 * electrónica avanzada ni se manda un correo de verdad.
 */
export async function firmar(documentoId: string) {
  const { quien } = await exigirTrabajador();
  await conRechazo("/trabajador/firmar", async () => {
    const { trabajadorId } = quien;
    const documento = await db.documento.findFirst({
      where: { AND: [{ id: documentoId, enviadoAFirmaEn: { not: null } }, alcance(quien).documentos] },
      include: { firmas: true, asignacion: { include: { contratoMarco: { include: { contratista: true } } } } },
    });
    if (!documento?.asignacion) throw new RechazoDeLaCarpeta("no_existe");
    if (documento.firmas.some((f) => f.firmante === "trabajador")) throw new RechazoDeLaCarpeta("ya_firmado");
    const acepto = await db.consentimiento.findFirst({ where: { trabajadorId, tipo: "firma_electronica" } });
    if (!acepto) throw new RechazoDeLaCarpeta("falta_aceptar");

    const contenido = documento.ruta ? await abrir(documento.ruta) : Buffer.from(documento.texto ?? "", "utf8");
    const { email, nombre, rut } = await db.trabajador.findUniqueOrThrow({ where: { id: trabajadorId } });
    const { asignacion } = documento;
    const marco = asignacion.contratoMarco;

    // Un borrador del agente con las dos firmas deja de ser borrador: pasa al legajo con su
    // constancia de firma y el agente revisa de nuevo al trabajador. El texto no cambia.
    const empleador = documento.firmas.find((f) => f.firmante === "empleador");
    // El comprobante de un permiso o una falta no entra al legajo: no hay nada que revisar, los días
    // quedan justificados con la firma.
    const ausencia = documento.papel === PAPEL_DE_AUSENCIA ? AusenciaGuardada.parse(documento.clasificacion) : null;
    if (ausencia && (ausencia.anulada || ausencia.registradaEn)) throw new RechazoDeLaCarpeta("no_existe");
    const completo = !ausencia && documento.origen === "redactado" && documento.texto && empleador;
    // Si un intento anterior alcanzó a guardar la copia y después falló, se guarda de nuevo.
    if (completo) await borrar(`${documento.id}.txt`);
    const firmado = completo
      ? {
          origen: "subido" as const,
          // Llega al legajo ahora: con esta fecha el legajo queda «en revisión» hasta el nuevo veredicto.
          creadoEn: new Date(),
          mime: "text/plain",
          ruta: await guardar(
            documento.id,
            Buffer.from(
              [
                documento.texto,
                "",
                "Constancia de firma (simulada en esta demostración)",
                `Firma del empleador: ${marco.contratista.razonSocial}, firmado el ${dia(empleador.firmadaEn)}.`,
                `Firma del trabajador: ${nombre}${rut ? `, RUT ${rut}` : ""}, firmado el ${dia(new Date())}.`,
              ].join("\n"),
              "utf8",
            ),
            { mime: "text/plain", extension: "txt" },
          ),
        }
      : null;

    await db.$transaction(async (tx) => {
      await tx.firmaElectronica.create({
        data: {
          documentoId: documento.id,
          firmante: "trabajador",
          trabajadorId,
          huella: createHash("sha256").update(contenido).digest("hex"),
          simulada: true,
          evidencia: await evidencia(),
          copiaEnviadaA: email,
          copiaEnviadaEn: email ? new Date() : null,
        },
      });
      await tx.bitacora.create({
        data: {
          obraId: asignacion.contratoMarco.obraId,
          actor: "trabajador",
          trabajadorId,
          accion: "firmar_documento",
          contratoMarcoId: asignacion.contratoMarcoId,
          asignacionId: asignacion.id,
          entrada: { documentoId: documento.id, simulada: true },
        },
      });
      if (ausencia) {
        await avisarAlEmpleador(tx, asignacion, { ...avisarAcuerdo({ nombre, ...ausencia }), clave: `ausencia:firmado:${documento.id}` });
        await encolar(
          tx,
          {
            tipo: "plazo_vencido",
            plazo: "ausencia_acordada",
            obraId: marco.obraId,
            porCuentaDe: { rol: "contratista", empresaId: marco.contratistaId },
            contratoMarcoId: marco.id,
            asignacionId: asignacion.id,
            documentoId: documento.id,
            fecha: fechaEnChile(),
          },
          `ausencia_acordada:${documento.id}`,
        );
        return;
      }
      await avisarAlEmpleador(tx, asignacion, {
        asunto: `${nombre} firmó «${documento.nombre}»`,
        texto: firmado
          ? `${nombre} firmó «${documento.nombre}» desde su carpeta. Con las dos firmas, el documento pasó a su legajo y el agente lo está revisando de nuevo.`
          : `${nombre} firmó «${documento.nombre}» desde su carpeta.`,
        clave: `firmado:${documento.id}`,
      });
      if (!firmado) return;
      await tx.documento.update({ where: { id: documento.id }, data: firmado });
      await tx.asignacion.updateMany({
        where: { id: asignacion.id, ingreso: "rechazado" },
        data: { ingreso: "pendiente", ingresoDecididoEn: null },
      });
      await encolar(tx, {
        tipo: "documentos_recibidos",
        obraId: marco.obraId,
        porCuentaDe: { rol: "contratista", empresaId: marco.contratistaId },
        contratoMarcoId: marco.id,
        documentos: [{ documentoId: documento.id, asignacionId: asignacion.id }],
      });
    });
  });
}

const COMENTARIO_MINIMO = 5;

/**
 * El trabajador no está de acuerdo con un documento que le mandaron a firmar. No lo firma: le
 * deja a su empleador por qué, y el documento sigue pendiente hasta que se converse.
 */
export async function objetarDocumento(documentoId: string, datos: FormData) {
  const { quien } = await exigirTrabajador();
  await conRechazo("/trabajador/firmar", async () => {
    const { trabajadorId } = quien;
    const documento = await db.documento.findFirst({
      where: { AND: [{ id: documentoId, enviadoAFirmaEn: { not: null } }, alcance(quien).documentos] },
      include: { firmas: true, asignacion: { include: { contratoMarco: true } } },
    });
    if (!documento?.asignacion) throw new RechazoDeLaCarpeta("no_existe");
    if (documento.firmas.some((f) => f.firmante === "trabajador")) throw new RechazoDeLaCarpeta("ya_firmado");
    const comentario = texto(datos, "comentario").slice(0, 500);
    if (comentario.length < COMENTARIO_MINIMO) throw new RechazoDeLaCarpeta("falta_comentario");

    const { nombre } = await db.trabajador.findUniqueOrThrow({ where: { id: trabajadorId } });
    const { asignacion } = documento;
    await db.$transaction(async (tx) => {
      await avisarAlEmpleador(tx, asignacion, {
        asunto: `${nombre} no está de acuerdo con «${documento.nombre}»`,
        texto: `${nombre} leyó «${documento.nombre}» y no lo firmó.\n\nLo que dice: «${comentario}»`,
        clave: `objetado:${documento.id}`,
      });
      await tx.bitacora.create({
        data: {
          obraId: asignacion.contratoMarco.obraId,
          actor: "trabajador",
          trabajadorId,
          accion: "objetar_documento",
          contratoMarcoId: asignacion.contratoMarcoId,
          asignacionId: asignacion.id,
          entrada: { documentoId: documento.id },
        },
      });
    });
  });
}

/**
 * El trabajador dice si un día que le registraron es cierto. Un «no calza» lleva su versión
 * escrita y avisa a la constructora: la plataforma no decide quién tiene la razón.
 */
export async function responderDia(registroId: string, respuesta: "confirmado" | "no_calza", datos: FormData) {
  const { quien, nombre } = await exigirTrabajador();
  await conRechazo("/trabajador/dias", async () => {
    const registro = await db.registroDia.findFirst({
      where: { AND: [{ id: registroId }, alcance(quien).registrosDia] },
      include: { obra: true, asignacion: true },
    });
    if (!registro?.asignacion) throw new RechazoDeLaCarpeta("no_existe");
    const comentario = texto(datos, "comentario").slice(0, 500);
    if (respuesta === "no_calza" && comentario.length < COMENTARIO_MINIMO) throw new RechazoDeLaCarpeta("falta_comentario");

    const { asignacion } = registro;
    const fecha = registro.fecha.toISOString().slice(0, 10);
    await db.$transaction(async (tx) => {
      await tx.registroDia.update({
        where: { id: registro.id },
        data: {
          confirmacion: respuesta,
          comentarioTrabajador: respuesta === "no_calza" ? comentario : null,
          respondidoEn: new Date(),
          // Si cambia lo que dijo, la respuesta que tenía ya no corresponde.
          respuestaReclamo: null,
          reclamoRespondidoEn: null,
        },
      });
      await tx.bitacora.create({
        data: {
          obraId: registro.obraId,
          actor: "trabajador",
          trabajadorId: quien.trabajadorId,
          accion: respuesta === "no_calza" ? "reclamar_dia" : "confirmar_dia",
          contratoMarcoId: asignacion.contratoMarcoId,
          asignacionId: asignacion.id,
          entrada: { registroDiaId: registro.id, fecha },
        },
      });
      if (respuesta === "confirmado") {
        await tx.aviso.updateMany({ where: { clave: `dia-no-calza:${registro.id}`, leidoEn: null }, data: { leidoEn: new Date() } });
      }
      if (respuesta === "no_calza") {
        const clave = `dia-no-calza:${registro.id}`;
        const aviso = {
          tipo: "escalamiento" as const,
          obraId: registro.obraId,
          contratoMarcoId: asignacion.contratoMarcoId,
          asignacionId: asignacion.id,
          paraEmpresaId: registro.obra.mandanteId,
          asunto: `${nombre} dice que su día ${fecha} no calza`,
          texto: `${nombre} revisó el día ${fecha} en ${registro.obra.nombre} y dice que no calza con lo registrado.\n\nSu versión: «${comentario}»\n\nRegistrado: ${registro.enFicha ? "su empleador lo declaró en la ficha" : "su empleador no lo declaró en la ficha"}; ${registro.enAsistencia ? `marcó asistencia${registro.horaEntrada ? ` a las ${registro.horaEntrada}` : ""}` : "no marcó asistencia"}.`,
        };
        await tx.aviso.upsert({ where: { clave }, update: { texto: aviso.texto, leidoEn: null }, create: { ...aviso, clave } });
      }
    });
  });
}

// Hasta cuántos días atrás se puede reclamar un día que no aparece.
const DIAS_PARA_RECLAMAR = 62;

/**
 * El trabajador dice que trabajó un día que no aparece ni en la ficha de su empleador ni en la
 * asistencia. No crea el día: deja el reclamo a la constructora, que es quien puede revisarlo,
 * y la constancia para él. El empleador no lo ve.
 */
export async function reclamarDiaFaltante(datos: FormData) {
  const { quien, nombre } = await exigirTrabajador();
  await conRechazo("/trabajador/dias", async () => {
    const fecha = texto(datos, "fecha");
    const desde = fechaEnChile(new Date(Date.now() - DIAS_PARA_RECLAMAR * 24 * 60 * 60 * 1000));
    if (!esDiaUsable(fecha) || fecha < desde) throw new RechazoDeLaCarpeta("dia_invalido");
    const comentario = texto(datos, "comentario").slice(0, 500);
    if (comentario.length < COMENTARIO_MINIMO) throw new RechazoDeLaCarpeta("falta_comentario");

    const ver = alcance(quien);
    const asignaciones = await db.asignacion.findMany({
      where: ver.asignaciones,
      orderBy: { creadaEn: "desc" },
      include: { contratoMarco: { include: { obra: true } } },
    });
    const asignacion = asignaciones.find((a) => enPlazoDelMarco(a.contratoMarco, fecha));
    if (!asignacion) throw new RechazoDeLaCarpeta("dia_invalido");
    const registrado = await db.registroDia.count({
      where: { AND: [ver.registrosDia, { fecha: comoDia(fecha), OR: [{ enFicha: true }, { enAsistencia: true }] }] },
    });
    if (registrado > 0) throw new RechazoDeLaCarpeta("dia_ya_registrado");

    const { obra } = asignacion.contratoMarco;
    const referencia = { obraId: obra.id, contratoMarcoId: asignacion.contratoMarcoId, asignacionId: asignacion.id };
    const clave = `dia-faltante:${asignacion.id}:${fecha}`;
    const elDia = fechaLarga(fecha);
    const ausente = (await justificadas({ asignacionId: asignacion.id })).some((a) => cubre(a, fecha));
    await db.$transaction(async (tx) => {
      const paraLaConstructora = {
        ...referencia,
        tipo: "escalamiento" as const,
        paraEmpresaId: obra.mandanteId,
        asunto: `${nombre} dice que trabajó el ${elDia} y no aparece`,
        texto: `${nombre} dice que trabajó el ${elDia} en ${obra.nombre}. Ese día no está en la ficha de su empleador ni en la asistencia${ausente ? ", y su empleador lo tiene como ausencia justificada: las dos versiones no calzan" : ""}.\n\nSu versión: «${comentario}»`,
      };
      await tx.aviso.upsert({
        where: { clave },
        update: { texto: paraLaConstructora.texto, leidoEn: null },
        create: { ...paraLaConstructora, clave },
      });
      const paraEl = {
        ...referencia,
        tipo: "aviso" as const,
        paraTrabajadorId: quien.trabajadorId,
        asunto: `Tu reclamo por el ${elDia} quedó registrado`,
        texto: `Dijiste que trabajaste el ${elDia} y que no aparece: «${comentario}». La constructora lo va a revisar.`,
      };
      await tx.aviso.upsert({
        where: { clave: `${clave}:constancia` },
        update: { texto: paraEl.texto, leidoEn: null },
        create: { ...paraEl, clave: `${clave}:constancia` },
      });
      await tx.bitacora.create({
        data: { ...referencia, actor: "trabajador", trabajadorId: quien.trabajadorId, accion: "reclamar_dia_faltante", entrada: { fecha } },
      });
    });
    // La constancia queda arriba de su carpeta, en lo último que le avisaron.
  }, "/trabajador");
}

/** El trabajador da por visto un aviso suyo: deja de aparecer arriba de su carpeta. */
export async function avisoVisto(avisoId: string) {
  const { quien } = await exigirTrabajador();
  await db.aviso.updateMany({
    where: { id: avisoId, paraTrabajadorId: quien.trabajadorId, leidoEn: null },
    data: { leidoEn: new Date() },
  });
  revalidatePath("/trabajador");
}
