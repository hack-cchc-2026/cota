import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { cargarActividad, type Hecho } from "@/app/_ui/Actividad";
import { boton, cx, enlace } from "@/app/_ui/estilos";
import { cuantos } from "@/app/_ui/formato";
import { Marca } from "@/app/_ui/Marca";
import { Cola } from "./Cola";
import { Marco } from "@/app/_ui/Marco";
import { Cifras, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { Pildoras } from "@/app/_ui/Pildoras";
import { Plegable } from "@/app/_ui/Plegable";
import { estadoDeLaCola } from "@/lib/eventos";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

// Hasta dónde llega solo: lo mismo que está escrito como candado en el código del agente.
const ALCANCES = [
  {
    titulo: "Hace solo",
    punto: "bg-bien",
    texto: "Lee los documentos, los cruza con el contrato marco, deja el veredicto con su cita, pide correcciones, redacta el anexo o la carta y escala cuando nadie responde.",
  },
  {
    titulo: "Propone y decide una persona",
    punto: "bg-ojo",
    texto: "Dejar entrar a un trabajador, enviar un documento a firma, amonestar, multar o retener del estado de pago.",
  },
  {
    titulo: "No hace nunca",
    punto: "bg-mal",
    texto: "Firmar por alguien, decidir un despido, cambiar un contrato ya firmado ni mostrarle a una parte los datos de otra.",
  },
];

const FILTROS = [
  { clave: "agente", nombre: "Del agente", pasa: (hecho: Hecho) => hecho.delAgente },
  { clave: "personas", nombre: "De las personas", pasa: (hecho: Hecho) => !hecho.delAgente },
] as const;

const dia = new Intl.DateTimeFormat("es-CL", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Santiago" });
const hora = new Intl.DateTimeFormat("es-CL", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "America/Santiago" });
const horaConSegundos = new Intl.DateTimeFormat("es-CL", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
  timeZone: "America/Santiago",
});
const conMayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

export default async function Agente({ searchParams }: PageProps<"/agente">) {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra");
  const [{ ver }, hechos, cola] = await Promise.all([
    searchParams,
    cargarActividad(alcance(sesion.quien)),
    estadoDeLaCola(alcance(sesion.quien)),
  ]);

  const filtro = FILTROS.find(({ clave }) => clave === ver);
  const visibles = filtro ? hechos.filter(filtro.pasa) : hechos;
  const suyos = hechos.filter((hecho) => hecho.delAgente);
  const pasos = suyos.flatMap((hecho) => hecho.pasos);
  const cuantosPasos = (comienzo: string) => pasos.filter(({ texto, rechazo }) => !rechazo && texto.startsWith(comienzo)).length;
  const rechazos = pasos.filter(({ rechazo }) => rechazo).length;

  // La bitácora viene del más nuevo al más viejo: los días salen en ese mismo orden.
  const porDia = new Map<string, Hecho[]>();
  for (const hecho of visibles) {
    const clave = dia.format(hecho.cuando);
    porDia.set(clave, [...(porDia.get(clave) ?? []), hecho]);
  }

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo="Agente"
        estado="Todo lo que hizo solo y lo que decidió cada persona."
      >
        <Link href="/criterios" className={boton("secundario")}>
          Criterios de la obra
        </Link>
        {hechos.length > 0 && (
          <a href="/agente/bitacora" className={boton("secundario")}>
            Descargar la bitácora
          </a>
        )}
      </Encabezado>

      <Cola cola={cola} />

      <Plegable titulo="Hasta dónde llega" resumen="Revisa y propone. Nunca aprueba ni firma." className="mt-6">
        <p className="max-w-[72ch] text-texto-suave">
          Nadie le pregunta nada. Lo despierta un documento que llega, la ficha o la asistencia del día, o un plazo que vence.
        </p>
      <dl className="mt-4 grid gap-x-8 gap-y-4 pb-3 @3xl:grid-cols-3">
        {ALCANCES.map((alcanceDelAgente) => (
          <div key={alcanceDelAgente.titulo}>
            <dt className="flex items-center gap-2 font-medium">
              <span aria-hidden className={cx("size-2 shrink-0 rounded-full", alcanceDelAgente.punto)} />
              {alcanceDelAgente.titulo}
            </dt>
            <dd className="mt-1 text-15 text-texto-suave">{alcanceDelAgente.texto}</dd>
          </div>
        ))}
      </dl>
      </Plegable>

      {hechos.length === 0 ? (
        <div className="mt-7">
          <Vacio>
            Aquí aparece lo que hace el agente, paso por paso. Empieza solo cuando un contratista sube el primer documento.
          </Vacio>
        </div>
      ) : (
        <>
          <Cifras
            className="mt-7 border-t-0"
            cifras={[
              { rotulo: "Veces que despertó", valor: suyos.length },
              { rotulo: "Documentos leídos", valor: pasos.reduce((suma, { texto }) => suma + (Number(/^Leyó (\d+)/.exec(texto)?.[1]) || 0), 0) },
              { rotulo: "Borradores redactados", valor: cuantosPasos("Redactó") },
              { rotulo: "Avisos enviados", valor: cuantosPasos("Envió") + cuantosPasos("Escaló") },
              {
                rotulo: "Rechazos del código",
                valor: rechazos,
                detalle: rechazos > 0 ? "pasos que tuvo que corregir" : undefined,
              },
            ]}
          />

          <div className="mt-7">
            <Pildoras
              rotulo="Filtrar la actividad"
              activa={filtro?.clave ?? "todo"}
              opciones={[
                { clave: "todo", href: "/agente", nombre: "Todo", cuenta: hechos.length },
                ...FILTROS.map(({ clave, nombre, pasa }) => ({
                  clave,
                  href: `/agente?ver=${clave}`,
                  nombre,
                  cuenta: hechos.filter(pasa).length,
                })),
              ]}
            />
          </div>

          <div className="mt-4 space-y-2">
            {[...porDia].map(([fecha, delDia], indiceDelDia) => (
              <details key={fecha} open={indiceDelDia === 0} className="group/dia">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-fila hover:bg-realce [&::-webkit-details-marker]:hidden">
                  <h2 className="text-16 font-medium">{conMayuscula(fecha)}</h2>
                  <span className="text-15 text-texto-suave">{cuantos(delDia.length, "registro", "registros")}</span>
                  <ChevronDown aria-hidden size={18} strokeWidth={1.75} className="ml-auto text-texto-tenue transition-transform duration-150 group-open/dia:rotate-180" />
                </summary>
                <ol className="mt-2 border-t border-borde">
                  {delDia.map((hecho) => (
                    <li
                      key={hecho.clave}
                      className="grid gap-x-5 gap-y-0.5 border-b border-borde py-3.5 last:border-b-0 @2xl:grid-cols-[3.5rem_11rem_minmax(0,1fr)]"
                    >
                      <span className="text-13 leading-[1.7] text-texto-tenue tabular-nums">{hora.format(hecho.cuando)}</span>
                      <span className={cx("flex items-center gap-2 self-start", hecho.delAgente ? "font-medium" : "text-texto-suave")}>
                        {hecho.delAgente && <Marca className="size-4 shrink-0 text-primario" />}
                        <span className="truncate" title={hecho.autor}>
                          {hecho.autor}
                        </span>
                      </span>
                      <div className="min-w-0 max-w-[80ch]">
                        <p>
                          {hecho.resumen}{" "}
                          {hecho.asignacionId && (
                            <Link href={`/legajo/${hecho.asignacionId}`} className={cx(enlace, "whitespace-nowrap")}>
                              Ver el legajo
                            </Link>
                          )}
                        </p>
                        {hecho.pasos.length > 0 && (
                          <details className="group mt-1">
                            <summary className="inline-flex min-h-8 cursor-pointer list-none items-center text-13 text-texto-suave hover:text-texto [&::-webkit-details-marker]:hidden">
                              <span className="group-open:hidden">Ver los {cuantos(hecho.pasos.length, "paso", "pasos")}</span>
                              <span className="hidden group-open:inline">Ocultar los pasos</span>
                            </summary>
                            <ol className="mt-1 space-y-1.5 border-l-2 border-borde pl-4">
                              {hecho.pasos.map((paso, indice) => (
                                <li key={indice} className="grid gap-x-3 text-15 @xl:grid-cols-[4.5rem_minmax(0,1fr)]">
                                  <span className="text-13 leading-[1.7] text-texto-tenue tabular-nums">
                                    {horaConSegundos.format(paso.cuando)}
                                  </span>
                                  <span>
                                    {paso.texto}.
                                    {paso.rechazo && (
                                      <span className="mt-0.5 block text-texto-suave">
                                        <span className="font-medium text-texto">El código lo rechazó.</span> «{paso.rechazo}»
                                      </span>
                                    )}
                                  </span>
                                </li>
                              ))}
                            </ol>
                          </details>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </details>
            ))}
          </div>
        </>
      )}
    </Marco>
  );
}
