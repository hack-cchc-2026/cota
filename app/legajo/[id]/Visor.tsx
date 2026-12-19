import { ExternalLink } from "lucide-react";
import { ubicar } from "@/app/_ui/citas";
import { Marcado } from "@/app/_ui/Marcado";
import { Pildoras, type Pildora } from "@/app/_ui/Pildoras";
import type { Documento } from "@/prisma/generated/client";
import { textoDe, type Cita } from "./datos";

// Algunos textos vienen con marcas de título («## Primero»); en la hoja se leen sin ellas.
const sinMarcas = (texto: string) => texto.replace(/^#{1,6} +/gm, "");

/**
 * El documento sobre la mesa: es lo que se mira, y todo lo demás de la pantalla apunta a él.
 * Cuando es un texto, la cita elegida queda marcada dentro.
 */
export async function Visor({
  documento,
  cita,
  pestanas,
}: {
  documento: Documento;
  cita: Cita | null;
  pestanas: Pildora[];
}) {
  const texto = await textoDe(documento);
  const partes = texto && cita ? ubicar(texto, cita.texto) : null;
  const direccion = `/documentos/${documento.id}`;

  return (
    <div className="flex flex-col rounded-bloque border border-borde bg-superficie p-3 @xl:p-4 @4xl:max-h-[calc(100dvh-3rem)]">
      <div className="flex items-center justify-between gap-4 px-1">
        <h2 className="text-16 font-medium">
          Documentos <span className="text-13 font-normal text-texto-tenue tabular-nums">{pestanas.length}</span>
        </h2>
        <a
          href={direccion}
          target="_blank"
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2 text-13 text-texto-suave hover:text-texto"
        >
          <ExternalLink size={16} strokeWidth={1.75} aria-hidden />
          Abrir aparte
        </a>
      </div>
      <div className="mt-1">
        <Pildoras rotulo="Documentos de la carpeta" forma="archivo" activa={documento.id} opciones={pestanas} />
      </div>

      {documento.origen === "redactado" && (
        <p className="mt-2 px-1 text-13 text-texto-suave">Borrador redactado por el agente. Todavía no está firmado.</p>
      )}
      {cita && !partes && (
        <p className="mt-3 rounded-fila bg-primario-suave px-3 py-2 text-15">
          <span className="font-medium">Página {cita.pagina}.</span> «{cita.texto}»
        </p>
      )}

      <div className="mt-2 flex min-h-0 flex-1 flex-col rounded-fila bg-hundido p-2 @xl:p-3">
      <div data-hoja className="min-h-0 flex-1 overflow-y-auto rounded-chico border border-borde bg-papel @max-4xl:max-h-[70dvh]">
        {texto !== null ? (
          <div className="mx-auto max-w-[44rem] px-6 py-7 font-papel text-16 leading-[1.7] whitespace-pre-wrap text-texto @xl:px-10 @xl:py-9">
            {partes ? (
              <>
                {sinMarcas(partes[0])}
                <Marcado>{partes[1]}</Marcado>
                {sinMarcas(partes[2])}
              </>
            ) : (
              sinMarcas(texto)
            )}
          </div>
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
