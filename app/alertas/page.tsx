import Link from "next/link";
import { marcarAvisoLeido, responderDiaFaltante } from "@/app/avisos/acciones";
import { boton, campo, enlace, rotulo } from "@/app/_ui/estilos";
import { cuantos, momentoCorto } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Encabezado, Vacio } from "@/app/_ui/Pagina";
import { avisosDeMiEmpresa, type AvisoDeMiEmpresa } from "@/lib/avisos";
import { exigirUsuario } from "@/lib/sesion";

const TIPO = { aviso: "Aviso", recordatorio: "Recordatorio", escalamiento: "Para resolver" } as const;

function Fila({ aviso, esContratista }: { aviso: AvisoDeMiEmpresa; esContratista: boolean }) {
  return (
    <li className="border-b border-borde py-4">
      <p className="text-13 text-texto-tenue">
        {TIPO[aviso.tipo]}, {momentoCorto(aviso.creadoEn)}
        {!esContratista && aviso.contratista ? `, sobre ${aviso.contratista}` : ""}
      </p>
      <p className="mt-0.5 font-medium">{aviso.asunto}</p>
      <p className="mt-1 max-w-[72ch] whitespace-pre-line text-texto-suave">{aviso.texto}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
        {aviso.asignacionId && (
          <Link href={`/legajo/${aviso.asignacionId}`} className={enlace}>
            Abrir el legajo{aviso.trabajador ? ` de ${aviso.trabajador}` : ""}
          </Link>
        )}
        {aviso.esDiaFaltante && !aviso.leidoEn && (
          <details className="w-full">
            <summary className="cursor-pointer text-15 text-primario">Responderle</summary>
            <form action={responderDiaFaltante.bind(null, aviso.id)} className="mt-2 max-w-md space-y-3">
              <label className={rotulo}>
                Qué le respondes
                <input name="respuesta" required minLength={10} maxLength={500} className={campo} />
              </label>
              <button className={boton("secundario", "chico")}>Enviar la respuesta</button>
            </form>
          </details>
        )}
        {aviso.leidoEn ? (
          <span className="text-13 text-texto-tenue">Leído {momentoCorto(aviso.leidoEn)}</span>
        ) : (
          <form action={marcarAvisoLeido.bind(null, aviso.id)}>
            <button className={boton("secundario", "chico")}>Marcar como leído</button>
          </form>
        )}
      </div>
    </li>
  );
}

export default async function Alertas() {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  const esContratista = sesion.quien.rol === "contratista";
  const { porLeer, leidos } = await avisosDeMiEmpresa(sesion.quien);

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo={esContratista ? "Avisos" : "Alertas"}
        estado={
          porLeer.length + leidos.length === 0
            ? esContratista
              ? "Todavía no tienes avisos."
              : "Todavía no hay nada que resolver."
            : porLeer.length === 0
              ? "No tienes nada por leer."
              : `${cuantos(porLeer.length, "por leer", "por leer")}. ${
                  esContratista
                    ? "Lo que el agente te pidió corregir o te recordó, y lo que te respondió tu gente."
                    : "Lo que el agente no pudo resolver solo, y lo que reclamó un contratista o un trabajador."
                }`
        }
      />
      {porLeer.length + leidos.length === 0 ? (
        <div className="mt-7">
          <Vacio>
            {esContratista
              ? "Cuando el agente encuentre algo que corregir en tu gente, o un trabajador te responda, queda aquí."
              : "Cuando algo necesite una decisión tuya, queda aquí con su explicación."}
          </Vacio>
        </div>
      ) : (
        <>
          {porLeer.length > 0 && (
            <ul className="mt-7 max-w-3xl border-t border-borde">
              {porLeer.map((aviso) => (
                <Fila key={aviso.id} aviso={aviso} esContratista={esContratista} />
              ))}
            </ul>
          )}
          {leidos.length > 0 && (
            <details className="mt-8 max-w-3xl" open={porLeer.length === 0}>
              <summary className="cursor-pointer text-19 font-medium">Ya leídos ({leidos.length})</summary>
              <ul className="mt-3 border-t border-borde">
                {leidos.map((aviso) => (
                  <Fila key={aviso.id} aviso={aviso} esContratista={esContratista} />
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </Marco>
  );
}
