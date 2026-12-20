import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { marcarAvisoLeido, responderDiaFaltante } from "@/app/avisos/acciones";
import { boton, campo, cx, enlace, rotulo } from "@/app/_ui/estilos";
import { cuantos, momentoCorto } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Encabezado, Vacio } from "@/app/_ui/Pagina";
import { avisosDeMiEmpresa, type AvisoDeMiEmpresa } from "@/lib/avisos";
import { exigirUsuario } from "@/lib/sesion";

const TIPO = { aviso: "Aviso", recordatorio: "Recordatorio", escalamiento: "Para resolver" } as const;

function Fila({ aviso, esContratista }: { aviso: AvisoDeMiEmpresa; esContratista: boolean }) {
  const sinLeer = !aviso.leidoEn;
  return (
    <li
      className={cx(
        "relative border-b border-borde last:border-b-0",
        // Lo que el agente no pudo resolver solo va marcado mientras nadie lo lea.
        sinLeer && aviso.tipo === "escalamiento" && "before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-ojo",
      )}
    >
      <details name="avisos" className="group/aviso">
        <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3.5 px-5 py-3 hover:bg-hundido/60 [&::-webkit-details-marker]:hidden">
          <span aria-hidden className={cx("size-2 shrink-0 rounded-full", sinLeer ? "bg-primario" : "border border-borde-fuerte")} />
          <span className="min-w-0 flex-1">
            <span className={cx("block text-pretty", sinLeer && "font-medium")}>
              {aviso.asunto}
              {sinLeer && <span className="sr-only"> (sin leer)</span>}
            </span>
            <span className="block text-13 text-texto-suave">
              {!esContratista && aviso.contratista ? `${aviso.contratista}, ` : ""}
              {momentoCorto(aviso.creadoEn)}
            </span>
          </span>
          {aviso.tipo !== "aviso" && <span className="shrink-0 text-13 text-texto-suave">{TIPO[aviso.tipo]}</span>}
          <ChevronDown
            aria-hidden
            size={18}
            strokeWidth={1.75}
            className="shrink-0 text-texto-tenue transition-transform duration-150 group-open/aviso:rotate-180"
          />
        </summary>
        <div className="px-5 pb-4 pl-[2.625rem]">
        <p className="max-w-[72ch] whitespace-pre-line text-15 text-texto-suave">{aviso.texto}</p>
        {aviso.leidoEn && <p className="mt-1.5 text-13 text-texto-tenue">Leído el {momentoCorto(aviso.leidoEn)}</p>}
        {aviso.esDiaFaltante && sinLeer && (
          <details className="mt-2">
            <summary className={cx(enlace, "flex min-h-9 cursor-pointer list-none items-center text-15 [&::-webkit-details-marker]:hidden")}>
              Responderle
            </summary>
            <form action={responderDiaFaltante.bind(null, aviso.id)} className="mt-1 max-w-md space-y-3 pb-1">
              <label className={rotulo}>
                Qué le respondes
                <input name="respuesta" required minLength={10} maxLength={500} className={campo} />
              </label>
              <button className={boton("secundario", "chico")}>Enviar la respuesta</button>
            </form>
          </details>
        )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {aviso.asignacionId && (
          <Link href={`/legajo/${aviso.asignacionId}`} className={boton(sinLeer ? "secundario" : "fantasma", "chico")}>
            {esContratista ? "Abrir su carpeta" : "Abrir su legajo"}
          </Link>
        )}
        {sinLeer && (
          <form action={marcarAvisoLeido.bind(null, aviso.id)}>
            <button className={boton("fantasma", "chico")}>Marcar como leído</button>
          </form>
        )}
      </div>
        </div>
      </details>
    </li>
  );
}

const TARJETA = "@container overflow-hidden rounded-bloque border border-borde bg-superficie";

export default async function Alertas() {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  const esContratista = sesion.quien.rol === "contratista";
  const { porLeer, leidos } = await avisosDeMiEmpresa(sesion.quien);
  const hay = porLeer.length + leidos.length > 0;

  return (
    <Marco sesion={sesion} lienzo={hay}>
      <Encabezado
        titulo={esContratista ? "Avisos" : "Alertas"}
        estado={
          !hay
            ? esContratista
              ? "Todavía no tienes avisos."
              : "Todavía no hay nada que resolver."
            : porLeer.length === 0
              ? "No tienes nada por leer."
              : `${cuantos(porLeer.length, "por leer", "por leer")}. Toca uno para verlo completo.`
        }
      />
      {!hay ? (
        <div className="mt-7">
          <Vacio>
            {esContratista
              ? "Cuando el agente encuentre algo que corregir en tu gente, o un trabajador te responda, queda aquí."
              : "Cuando algo necesite una decisión tuya, queda aquí con su explicación."}
          </Vacio>
        </div>
      ) : (
        <div className="mt-6 grid max-w-3xl gap-4">
          {porLeer.length > 0 && (
            <section aria-label="Por leer" className={TARJETA}>
              <h2 className="flex items-baseline gap-2 border-b border-borde px-5 py-3 font-medium">
                Por leer <span className="text-15 font-normal text-texto-tenue tabular-nums">{porLeer.length}</span>
              </h2>
              <ul>
                {porLeer.map((aviso) => (
                  <Fila key={aviso.id} aviso={aviso} esContratista={esContratista} />
                ))}
              </ul>
            </section>
          )}
          {leidos.length > 0 && (
            <details className={cx(TARJETA, "group")} open={porLeer.length === 0}>
              <summary className="flex min-h-12 cursor-pointer list-none items-baseline gap-2 px-5 py-3 font-medium [&::-webkit-details-marker]:hidden">
                Ya leídos <span className="text-15 font-normal text-texto-tenue tabular-nums">{leidos.length}</span>
                <span className="ml-auto text-15 font-normal text-primario group-open:hidden">Ver</span>
                <span className="ml-auto hidden text-15 font-normal text-primario group-open:inline">Ocultar</span>
              </summary>
              <ul className="border-t border-borde">
                {leidos.map((aviso) => (
                  <Fila key={aviso.id} aviso={aviso} esContratista={esContratista} />
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </Marco>
  );
}
