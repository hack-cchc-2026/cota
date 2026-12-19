"use client";

import { FolderUp } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";
import { useFormStatus } from "react-dom";
import { boton, campoEnLinea, cx } from "@/app/_ui/estilos";
import { subirCarpeta } from "./acciones";

const A_LA_VISTA = 6;

/** Los archivos de lo que se soltó, entrando a las carpetas que vengan. */
async function archivosDe(entradas: FileSystemEntry[]): Promise<File[]> {
  const archivos: File[] = [];
  const leer = async (entrada: FileSystemEntry): Promise<void> => {
    if (entrada.isFile) {
      archivos.push(await new Promise<File>((listo, falla) => (entrada as FileSystemFileEntry).file(listo, falla)));
      return;
    }
    const lector = (entrada as FileSystemDirectoryEntry).createReader();
    // El navegador entrega el contenido de una carpeta por tandas: se pide hasta que no quede nada.
    for (;;) {
      const tanda = await new Promise<FileSystemEntry[]>((listo, falla) => lector.readEntries(listo, falla));
      if (tanda.length === 0) return;
      for (const hija of tanda) await leer(hija);
    }
  };
  for (const entrada of entradas) await leer(entrada);
  return archivos.filter(({ name }) => !name.startsWith("."));
}

function Entregar({ cuantos, sobran }: { cuantos: number; sobran: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || sobran} className={boton("principal", "grande")}>
      {pending ? "Subiendo…" : `Entregar ${cuantos === 1 ? "1 archivo" : `${cuantos} archivos`} al agente`}
    </button>
  );
}

/**
 * La zona para soltar la carpeta completa: todos los archivos juntos, sin decir qué es cada
 * uno. Los archivos quedan en el campo `archivos` del formulario y se envían con un botón.
 */
export function Soltar({
  contratos,
  envio,
  formatos,
  maximo,
}: {
  contratos: { id: string; nombre: string }[];
  envio: string;
  formatos: string;
  maximo: number;
}) {
  const [encima, setEncima] = useState(false);
  const [elegidos, setElegidos] = useState<string[]>([]);
  const entrada = useRef<HTMLInputElement>(null);
  const carpeta = useRef<HTMLInputElement>(null);
  const sobran = elegidos.length > maximo;

  /** Deja en el formulario los archivos que sirven: sin los ocultos ni los de un formato que no se lee. */
  const poner = (archivos: File[]) => {
    const sirven = archivos.filter(({ name }) => !name.startsWith(".") && formatos.split(",").some((formato) => name.toLowerCase().endsWith(formato)));
    if (sirven.length === 0 || !entrada.current) return;
    const lote = new DataTransfer();
    for (const archivo of sirven) lote.items.add(archivo);
    entrada.current.files = lote.files;
    setElegidos(sirven.map(({ name }) => name));
  };

  const soltar = async (evento: DragEvent) => {
    evento.preventDefault();
    setEncima(false);
    // Las entradas hay que pedirlas dentro del evento: después el navegador ya no las entrega.
    const entradas = [...evento.dataTransfer.items].flatMap((item) => item.webkitGetAsEntry() ?? []);
    const archivos = await archivosDe(entradas);
    if (archivos.length === 0 || !entrada.current) return;
    const lote = new DataTransfer();
    for (const archivo of archivos) lote.items.add(archivo);
    entrada.current.files = lote.files;
    setElegidos(archivos.map(({ name }) => name));
  };

  return (
    <form
      action={subirCarpeta}
      onDragOver={(evento) => {
        evento.preventDefault();
        setEncima(true);
      }}
      onDragLeave={() => setEncima(false)}
      onDrop={soltar}
      className={cx(
        "mt-6 flex min-h-[22rem] flex-col items-center justify-center rounded-bloque border-2 border-dashed px-6 py-12 text-center transition-colors duration-150",
        encima ? "border-primario bg-primario-suave" : "border-borde-fuerte bg-superficie",
      )}
    >
      <input type="hidden" name="envio" value={envio} />
      <input
        ref={entrada}
        type="file"
        name="archivos"
        multiple
        accept={formatos}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(evento) => setElegidos([...(evento.target.files ?? [])].map(({ name }) => name))}
      />
      <FolderUp aria-hidden className="size-9 text-texto-tenue" strokeWidth={1.5} />

      {elegidos.length === 0 ? (
        <>
          <h2 className="mt-4 text-22 font-medium text-balance">Suelta aquí la carpeta completa</h2>
          <p className="mt-2 max-w-[52ch] text-16 text-texto-suave text-pretty">
            Contratos, anexos y papeles de todos tus trabajadores, juntos y con el nombre que tengan. No hace falta decir qué es
            cada archivo ni de quién.
          </p>
        </>
      ) : (
        <>
          <h2 className="mt-4 text-22 font-medium tabular-nums">
            {elegidos.length === 1 ? "1 archivo listo" : `${elegidos.length} archivos listos`}
          </h2>
          <p className="mt-2 max-w-[64ch] font-mono text-13 text-texto-suave text-pretty">
            {elegidos.slice(0, A_LA_VISTA).join(", ")}
            {elegidos.length > A_LA_VISTA && <span className="font-sans"> y {elegidos.length - A_LA_VISTA} más</span>}
          </p>
          {sobran && (
            <p role="alert" className="mt-3 text-15 font-medium text-mal">
              Son demasiados de una vez. Sube hasta {maximo} archivos por carpeta.
            </p>
          )}
        </>
      )}

      {contratos.length === 1 ? (
        <input type="hidden" name="contratoMarcoId" value={contratos[0]!.id} />
      ) : (
        <label className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-15">
          ¿De qué obra son?
          <select name="contratoMarcoId" required className={campoEnLinea}>
            {contratos.map((contrato) => (
              <option key={contrato.id} value={contrato.id}>
                {contrato.nombre}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        {elegidos.length > 0 && <Entregar cuantos={elegidos.length} sobran={sobran} />}
        <button
          type="button"
          onClick={() => entrada.current?.click()}
          className={boton(elegidos.length > 0 ? "secundario" : "principal", "grande")}
        >
          {elegidos.length > 0 ? "Elegir otros" : "Elegir archivos"}
        </button>
        {/* El explorador de archivos no deja marcar una carpeta: para eso va este otro botón. */}
        <input
          ref={carpeta}
          type="file"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          {...{ webkitdirectory: "" }}
          onChange={(evento) => poner([...(evento.target.files ?? [])])}
        />
        <button type="button" onClick={() => carpeta.current?.click()} className={boton("secundario", "grande")}>
          Elegir una carpeta
        </button>
      </div>
    </form>
  );
}
