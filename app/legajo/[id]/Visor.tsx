import { ubicar } from "@/app/_ui/citas";
import type { Documento } from "@/prisma/generated/client";
import { textoDe, type Cita } from "./datos";

/** El documento, con la cita elegida marcada cuando es un texto. */
export async function Visor({ documento, cita }: { documento: Documento; cita: Cita | null }) {
  const texto = await textoDe(documento);
  const partes = texto && cita ? ubicar(texto, cita.texto) : null;
  const direccion = `/documentos/${documento.id}`;

  return (
    <div className="overflow-hidden rounded-lg border border-stone-200 bg-white">
      <div className="flex items-baseline justify-between gap-3 border-b border-stone-200 px-4 py-2">
        <p className="text-sm font-medium">
          {documento.nombre}
          {documento.origen === "redactado" && (
            <span className="ml-2 font-normal text-stone-500">Borrador redactado por el agente, sin firmar</span>
          )}
        </p>
        <a href={direccion} target="_blank" className="text-xs whitespace-nowrap text-sky-700 underline">
          Abrir aparte
        </a>
      </div>
      {cita && !partes && (
        <p className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
          <span className="font-medium">Página {cita.pagina}:</span> «{cita.texto}»
        </p>
      )}
      {texto !== null ? (
        <div className="max-h-[75vh] overflow-y-auto px-5 py-4 font-serif text-[15px] leading-relaxed whitespace-pre-wrap text-stone-800">
          {partes ? (
            <>
              {partes[0]}
              <mark className="rounded bg-amber-200 px-0.5">{partes[1]}</mark>
              {partes[2]}
            </>
          ) : (
            texto
          )}
        </div>
      ) : documento.mime?.startsWith("image/") ? (
        <img src={direccion} alt={documento.nombre} className="max-h-[75vh] w-full object-contain" />
      ) : documento.mime === "application/pdf" ? (
        <iframe src={`${direccion}#page=${cita?.pagina ?? 1}`} title={documento.nombre} className="h-[75vh] w-full" />
      ) : (
        <p className="px-4 py-6 text-sm text-stone-600">Este documento se registró sin archivo.</p>
      )}
    </div>
  );
}
