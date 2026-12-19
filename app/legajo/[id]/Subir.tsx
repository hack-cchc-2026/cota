import { enviarDocumentos } from "@/app/contratista/cargar/acciones";
import { Archivo } from "@/app/_ui/Archivo";
import { Dialogo } from "@/app/_ui/Dialogo";
import { boton } from "@/app/_ui/estilos";
import { FORMATOS_ACEPTADOS } from "@/lib/documentos";
import { contieneFrase, PAPELES_EXIGIDOS } from "@/lib/reglas";
import type { Documento } from "@/prisma/generated/client";

type Variante = Parameters<typeof boton>[0];

/** El panel para subir documentos de un trabajador sin salir de su carpeta. */
export function Subir({
  asignacionId,
  trabajador,
  documentos,
  abrir = "Agregar documentos",
  variante = "secundario",
}: {
  asignacionId: string;
  trabajador: string;
  documentos: Documento[];
  abrir?: string;
  variante?: Variante;
}) {
  const subidos = documentos.filter(({ origen, asignacionId: suya }) => origen === "subido" && suya === asignacionId);
  const hayContrato = subidos.some(({ tipo }) => tipo === "contrato_trabajo");
  const hayBorrador = documentos.some(({ origen }) => origen === "redactado");
  const cargado = "Ya está cargado. Sube otro solo si cambió.";

  return (
    <Dialogo
      abrir={abrir}
      variante={variante}
      forma="lateral"
      titulo={`Documentos de ${trabajador}`}
      descripcion="PDF o foto JPG, PNG o WebP, hasta 10 MB cada uno. Con lo que subas, el agente revisa la carpeta completa de nuevo."
    >
      <form action={enviarDocumentos} className="space-y-6">
        <input type="hidden" name="asignacionId" value={asignacionId} />
        <fieldset className="space-y-2.5">
          <legend className="mb-2.5 text-13 font-medium text-texto-suave">Contrato</legend>
          <Archivo
            name="contrato"
            nombre="Contrato de trabajo"
            estado={hayContrato ? cargado : "Falta"}
            falta={!hayContrato}
            accept={FORMATOS_ACEPTADOS}
          />
          <Archivo
            name="anexo"
            nombre="Anexos"
            estado={hayBorrador ? "Sube aquí el anexo ya firmado." : "Solo si tiene. Puedes elegir varios."}
            falta={hayBorrador}
            accept={FORMATOS_ACEPTADOS}
            multiple
          />
        </fieldset>
        <fieldset className="space-y-2.5">
          <legend className="mb-2.5 text-13 font-medium text-texto-suave">Papeles de ingreso</legend>
          {PAPELES_EXIGIDOS.map((papel, indice) => {
            const esta = subidos.some(
              ({ tipo, nombre }) => tipo === "papel_legajo" && papel.formas.some((forma) => contieneFrase(nombre, forma)),
            );
            return (
              <Archivo
                key={papel.nombre}
                name={`papel-${indice}`}
                nombre={papel.nombre}
                estado={esta ? cargado : "Falta"}
                falta={!esta}
                accept={FORMATOS_ACEPTADOS}
              />
            );
          })}
        </fieldset>
        <div>
          <button className={boton("principal", "grande")}>Enviar a revisión</button>
          <p className="mt-3 text-13 text-texto-suave">El ingreso a la obra lo aprueba una persona de la constructora, no el agente.</p>
        </div>
      </form>
    </Dialogo>
  );
}
