import { ExternalLink, Printer } from "lucide-react";
import { partir } from "@/app/_ui/citas";
import { cx } from "@/app/_ui/estilos";
import { Marcado, type Tono } from "@/app/_ui/Marcado";
import { SE_IMPRIME } from "@/app/_ui/hoja";
import { Pildoras, type Pildora } from "@/app/_ui/Pildoras";
import { porQueNoSeAbre } from "@/lib/permisos/archivos";
import { sesionActual } from "@/lib/sesion";
import type { Documento } from "@/prisma/generated/client";
import { textoDe, type Cita } from "./datos";

// Algunos textos vienen con marcas de título («## Primero»); en la hoja se leen sin ellas.
const sinMarcas = (texto: string) => texto.replace(/^#{1,6} +/gm, "");

/** Un pasaje del documento que un problema cita: se marca apenas se abre. */
export type Observada = { clave: string; texto: string; pagina: number; tono: "mal" | "ojo"; regla: string };

const sinEspacios = (texto: string) => texto.replace(/\s+/g, " ").trim().toLowerCase();
const seCruzan = (a: string, b: string) => sinEspacios(a).includes(sinEspacios(b)) || sinEspacios(b).includes(sinEspacios(a));

const LEYENDA = { mal: ["bg-mal/15 decoration-mal", "impide el ingreso"], ojo: ["bg-ojo/25 decoration-ojo", "falta completar"] } as const;

/**
 * El documento sobre la mesa: es lo que se mira, y todo lo demás de la pantalla apunta a él.
 * Cuando es un texto, lo que está mal viene marcado desde que se abre, y la cita elegida también.
 */
export async function Visor({
  documento,
  cita,
  pestanas,
  observadas = [],
  titulo = "Documentos",
}: {
  documento: Documento;
  cita: Cita | null;
  pestanas: Pildora[];
  observadas?: Observada[];
  titulo?: string;
}) {
  // Algunos papeles traen datos que quien mira no necesita: ve la conclusión, no el archivo.
  const sesion = await sesionActual();
  const cerrado = sesion ? porQueNoSeAbre(sesion.quien, documento) : null;
  const texto = cerrado ? null : await textoDe(documento);
  // Si lo elegido cae dentro de algo observado, se destaca esa marca en vez de poner otra encima.
  const sobre = cita ? observadas.find((observada) => observada.clave === cita.clave || seCruzan(observada.texto, cita.texto)) : null;
  const marcas: { clave: string; texto: string; tono: Tono; regla?: string }[] = [
    ...(cita && !sobre ? [{ clave: cita.clave, texto: cita.texto, tono: "elegida" as const }] : []),
    ...observadas,
  ];
  const trozos = texto !== null ? partir(texto, marcas) : [];
  const puestas = trozos.flatMap(({ marca }) => (marca ? [marca.clave] : []));
  const elegida = sobre?.clave ?? cita?.clave ?? null;
  // Sin nada elegido, la hoja parte en lo primero que está mal.
  const destino = elegida && puestas.includes(elegida) ? elegida : (puestas[0] ?? null);
  const sinMarcar = observadas.filter(({ clave }) => !puestas.includes(clave));
  const tonos = (["mal", "ojo"] as const).filter((tono) => observadas.some((observada) => observada.tono === tono));
  const direccion = `/documentos/${documento.id}`;
  // Un contrato o un anexo en texto se puede imprimir para firmarlo en papel.
  const imprimible = texto !== null && (SE_IMPRIME as readonly string[]).includes(documento.tipo);

  return (
    <div className="flex flex-col rounded-bloque border border-borde bg-superficie p-3 @xl:p-4 @4xl:max-h-[calc(100dvh-3rem)]">
      <div className="flex items-center justify-between gap-4 px-1">
        <h2 className="text-16 font-medium">
          {titulo} {pestanas.length > 1 && <span className="text-13 font-normal text-texto-tenue tabular-nums">{pestanas.length}</span>}
        </h2>
        <div className="flex shrink-0 items-center gap-1">
          {imprimible && (
            <a
              href={`${direccion}/imprimir?abrir=1`}
              target="_blank"
              className="inline-flex h-8 items-center gap-1.5 rounded-full px-2 max-md:h-10 text-13 text-texto-suave hover:text-texto"
            >
              <Printer size={16} strokeWidth={1.75} aria-hidden />
              Imprimir
            </a>
          )}
          {!cerrado && (
            <a
              href={direccion}
              target="_blank"
              className="inline-flex h-8 items-center gap-1.5 rounded-full px-2 max-md:h-10 text-13 text-texto-suave hover:text-texto"
            >
              <ExternalLink size={16} strokeWidth={1.75} aria-hidden />
              Abrir aparte
            </a>
          )}
        </div>
      </div>
      <div className="mt-1">
        <Pildoras rotulo={titulo} forma="archivo" activa={documento.id} opciones={pestanas} />
      </div>

      {documento.origen === "redactado" && (
        <p className="mt-2 px-1 text-13 text-texto-suave">Borrador redactado por el agente. Todavía no está firmado.</p>
      )}
      {tonos.length > 0 && (
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-13 text-texto-suave">
          Marcado en el documento:
          {tonos.map((tono) => (
            <span key={tono} className="inline-flex items-center gap-1.5">
              <span aria-hidden className={cx("h-3.5 w-6 rounded-[3px] border-b-2", LEYENDA[tono][0].replace("decoration-", "border-"))} />
              {LEYENDA[tono][1]}
            </span>
          ))}
        </p>
      )}
      {/* Lo que no se puede marcar dentro (un PDF, una foto) se dice arriba, con su página. */}
      {sinMarcar.map((observada) => (
        <p
          key={observada.clave}
          className={cx(
            "mt-2 rounded-fila px-3 py-2 text-15",
            observada.tono === "mal" ? "bg-mal/10" : "bg-ojo/20",
            observada.clave === elegida && "outline-2 outline-primario",
          )}
        >
          <span className="font-medium">
            {observada.regla}, página {observada.pagina}.
          </span>{" "}
          <span className="font-papel">«{observada.texto}»</span>
        </p>
      ))}
      {cita && !sobre && !puestas.includes(cita.clave) && (
        <p className="mt-2 rounded-fila bg-primario-suave px-3 py-2 text-15">
          <span className="font-medium">Página {cita.pagina}.</span> <span className="font-papel">«{cita.texto}»</span>
        </p>
      )}

      <div className="mt-2 flex min-h-0 flex-1 flex-col rounded-fila bg-hundido p-2 @xl:p-3">
      <div data-hoja className="min-h-0 flex-1 overflow-y-auto rounded-chico border border-borde bg-papel @max-4xl:max-h-[70dvh]">
        {texto !== null ? (
          <div className="mx-auto max-w-[44rem] px-6 py-7 font-papel text-16 leading-[1.7] whitespace-pre-wrap text-texto @xl:px-10 @xl:py-9">
            {trozos.map(({ texto: trozo, marca }, indice) =>
              marca ? (
                <Marcado
                  key={indice}
                  tono={marca.tono}
                  titulo={marca.regla}
                  elegida={marca.clave === elegida}
                  mover={marca.clave === destino && (elegida === destino ? "pagina" : "hoja")}
                >
                  {trozo}
                </Marcado>
              ) : (
                sinMarcas(trozo)
              ),
            )}
          </div>
        ) : cerrado ? (
          <p className="px-6 py-7 text-15 text-texto-suave">{cerrado}</p>
        ) : documento.mime?.startsWith("image/") ? (
          <img src={direccion} alt={documento.nombre} className="w-full object-contain" />
        ) : documento.mime === "application/pdf" ? (
          <iframe src={`${direccion}#page=${cita?.pagina ?? 1}`} title={documento.nombre} className="h-[75dvh] w-full" />
        ) : (
          <p className="px-6 py-10 text-15 text-texto-suave">Este documento se registró sin archivo.</p>
        )}
      </div>
      </div>
    </div>
  );
}
