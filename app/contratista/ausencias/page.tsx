import { CalendarCheck, CalendarOff, PenLine } from "lucide-react";
import { BotonDeEnvio } from "@/app/_ui/BotonDeEnvio";
import { archivo, boton, enlace } from "@/app/_ui/estilos";
import { momentoCorto } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import { ausenciasDe, yaPaso, type Ausencia } from "@/lib/ausencias";
import { db } from "@/lib/db";
import { FALLAS, FORMATOS_ACEPTADOS } from "@/lib/documentos";
import { alcance } from "@/lib/permisos";
import { MOTIVOS_DE_AUSENCIA } from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";
import { enviarComprobante, retirarComprobante, subirFirmado } from "./acciones";
import { Pedir } from "./Pedir";

const LISTO: Record<string, string> = {
  redactado: "Redacté el comprobante. Léelo aquí abajo y envíalo cuando esté bien.",
  enviado: "Le llegó al trabajador para que lo lea y lo firme. Te aviso apenas responda.",
  registrada: "La licencia quedó registrada. Esos días no los cuento como falta.",
  papel: "Quedó guardado el comprobante firmado en papel. Esos días quedan justificados.",
  retirado: "Retiré el comprobante. Si hace falta, registra uno nuevo.",
};
const NO_SE_PUDO: Record<string, string> = { ...FALLAS, cambio: "Ese comprobante ya cambió de estado. Mira cómo está ahora." };

const QUE_FALTA: Record<Exclude<Ausencia["estado"], "lista">, string> = {
  por_enviar: "Falta que lo envíes",
  por_firmar: "Esperando la firma del trabajador",
  objetada: "El trabajador no está de acuerdo",
};

export default async function PermisosYFaltas({ searchParams }: PageProps<"/contratista/ausencias">) {
  const sesion = await exigirUsuario("contratista");
  const ver = alcance(sesion.quien);
  const { listo, falla, persona } = await searchParams;
  const [gente, ausencias] = await Promise.all([
    db.asignacion.findMany({
      where: { AND: [ver.asignaciones, { ingreso: { not: "rechazado" } }, { OR: [{ solicitud: null }, { solicitud: { estado: "aceptada" } }] }] },
      include: { trabajador: { select: { nombre: true } }, contratoMarco: { include: { obra: { select: { nombre: true } } } } },
      orderBy: { trabajador: { nombre: "asc" } },
    }),
    ausenciasDe(ver.documentos),
  ]);
  const pendientes = ausencias.filter((a) => a.estado !== "lista");
  const listas = ausencias.filter((a) => a.estado === "lista");

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo="Permisos y faltas"
        estado="Tu trabajador te lo pide en persona y tú lo registras aquí. El agente redacta el comprobante, los dos lo firman y esos días dejan de contar como falta."
      />
      {typeof listo === "string" && LISTO[listo] && (
        <Aviso tono="bien" className="mt-6">
          {LISTO[listo]}
        </Aviso>
      )}
      {typeof falla === "string" && NO_SE_PUDO[falla] && (
        <Aviso tono="mal" className="mt-6">
          {NO_SE_PUDO[falla]}
        </Aviso>
      )}

      <div className="mt-7 grid gap-6">
        {pendientes.length > 0 && (
          <Tarjeta id="pendientes" titulo="Por cerrar" icono={PenLine} cuenta={pendientes.length}>
            <ul>
              {pendientes.map((a) => (
                <li key={a.documentoId} id={a.documentoId} className="scroll-mt-6 border-t border-borde py-4 first:border-t-0">
                  <Pendiente ausencia={a} />
                </li>
              ))}
            </ul>
          </Tarjeta>
        )}

        <Tarjeta id="registrar" titulo="Registrar" icono={CalendarOff} detalle="Antes de redactar reviso las fechas contra los días de trabajo, la asistencia y sus otras ausencias.">
          {gente.length === 0 ? (
            <Vacio>Todavía no tienes trabajadores cargados.</Vacio>
          ) : (
            <Pedir
              gente={gente.map((a) => ({ id: a.id, nombre: a.trabajador.nombre, obra: a.contratoMarco.obra.nombre }))}
              motivos={MOTIVOS_DE_AUSENCIA}
              elegida={gente.some((a) => a.id === persona) ? (persona as string) : undefined}
            />
          )}
        </Tarjeta>

        {listas.length > 0 && (
          <Tarjeta id="listas" titulo="Justificadas" icono={CalendarCheck} cuenta={listas.length} detalle="La constructora ve solo el nombre y las fechas, nunca el motivo.">
            <ul>
              {listas.map((a) => (
                <li key={a.documentoId} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-borde py-3 first:border-t-0">
                  <div className="min-w-0">
                    <p className="text-15 font-medium">{a.nombre}</p>
                    <p className="text-15 text-texto-suave">
                      {a.documento}. {comoQuedo(a)}
                      {yaPaso(a) ? "" : " Vigente."}
                    </p>
                  </div>
                  <a href={`/documentos/${a.documentoId}`} target="_blank" className={enlace}>
                    Ver el comprobante
                  </a>
                </li>
              ))}
            </ul>
          </Tarjeta>
        )}
      </div>
    </Marco>
  );
}

const comoQuedo = (a: Ausencia) =>
  a.enPapel
    ? `Firmado en papel, subido ${momentoCorto(a.desdeCuando)}. No comprobé las firmas.`
    : a.clase === "licencia"
      ? `Registrada ${momentoCorto(a.desdeCuando)}.`
      : `Firmado por los dos, ${momentoCorto(a.desdeCuando)}.`;

function Pendiente({ ausencia: a }: { ausencia: Ausencia }) {
  const esLicencia = a.clase === "licencia";
  return (
    <>
      <p className="text-13 font-medium text-texto-suave">
        {a.estado === "por_enviar" && esLicencia ? "Falta que la registres" : QUE_FALTA[a.estado as keyof typeof QUE_FALTA]}
      </p>
      <p className="mt-0.5 text-16 font-medium">{a.nombre}</p>
      <p className="text-15 text-texto-suave">
        {a.documento}. {a.dias === 1 ? "Es 1 día" : `Son ${a.dias} días`} de trabajo.
      </p>
      {a.objecion && (
        <Aviso tono="ojo" className="mt-3">
          Lo que dice: «{a.objecion}». Conversen, retira este comprobante y registra uno nuevo con lo que acuerden.
        </Aviso>
      )}
      {a.estado === "por_enviar" && a.ojo.length > 0 && (
        <Aviso tono="ojo" className="mt-3">
          <p className="font-medium">Míralo antes de enviarlo:</p>
          <ul className="mt-1 grid gap-1">
            {a.ojo.map((linea) => (
              <li key={linea}>{linea}</li>
            ))}
          </ul>
        </Aviso>
      )}
      <details className="mt-3" open={a.estado === "por_enviar"}>
        <summary className={`cursor-pointer ${enlace}`}>El comprobante</summary>
        <div className="mt-2 max-w-[72ch] rounded-fila border border-borde bg-papel px-5 py-4 font-papel text-15 leading-[1.65] whitespace-pre-wrap">{a.texto}</div>
        <p className="mt-1.5 text-13 text-texto-tenue">La maqueta es una propuesta: falta que la confirme el abogado.</p>
      </details>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {a.estado === "por_enviar" && (
          <form action={enviarComprobante.bind(null, a.documentoId)}>
            <BotonDeEnvio className={boton("principal")}>{esLicencia ? "Registrar la licencia" : "Firmar y enviárselo"}</BotonDeEnvio>
          </form>
        )}
        {!esLicencia && a.estado !== "objetada" && (
          <a href={`/documentos/${a.documentoId}/imprimir?abrir=1`} target="_blank" className={boton("secundario")}>
            Imprimir
          </a>
        )}
        <form action={retirarComprobante.bind(null, a.documentoId)}>
          <button className={boton("fantasma")}>Retirar</button>
        </form>
      </div>
      {!esLicencia && a.estado !== "objetada" && (
        <details className="mt-3">
          <summary className={`cursor-pointer ${enlace}`}>Lo firmamos en papel</summary>
          <form action={subirFirmado.bind(null, a.documentoId)} className="mt-2 flex max-w-lg flex-wrap items-end gap-3">
            <label className="min-w-0 flex-1 text-13 font-medium">
              Foto o PDF con las dos firmas
              <input type="file" name="firmado" required accept={FORMATOS_ACEPTADOS} className={archivo} />
            </label>
            <button className={boton("secundario")}>Subirlo</button>
          </form>
        </details>
      )}
    </>
  );
}
