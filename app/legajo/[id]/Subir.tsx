import { randomUUID } from "node:crypto";
import { enviarDocumentos } from "@/app/contratista/cargar/acciones";
import { BotonDeEnvio } from "@/app/_ui/BotonDeEnvio";
import { Archivo } from "@/app/_ui/Archivo";
import { Dialogo } from "@/app/_ui/Dialogo";
import { boton } from "@/app/_ui/estilos";
import { codigoDePapel, FORMATOS_ACEPTADOS } from "@/lib/documentos";
import { contieneFrase, PAPELES_EXIGIDOS } from "@/lib/reglas";
import type { Documento } from "@/prisma/generated/client";

type Variante = Parameters<typeof boton>[0];

/** Qué documentos de un trabajador ya están cargados y cuáles faltan. Sin asignación, faltan todos. */
export function documentosPedidos(documentos: Documento[], asignacionId: string | null, pideAnexo = false) {
  const subidos = documentos.filter(({ origen, asignacionId: suya }) => origen === "subido" && suya === asignacionId);
  const hayContrato = subidos.some(({ tipo }) => tipo === "contrato_trabajo");
  const papeles = PAPELES_EXIGIDOS.map((papel, indice) => ({
    ...papel,
    indice,
    // Un papel cargado a mano se reconoce por su nombre; uno que ordenó el agente desde una carpeta, por su código.
    esta: subidos.some(
      ({ tipo, nombre, papel: codigo }) =>
        tipo === "papel_legajo" && (codigo === codigoDePapel(papel.nombre) || papel.formas.some((forma) => contieneFrase(nombre, forma))),
    ),
  }));
  return {
    hayContrato,
    anexos: subidos.filter(({ tipo }) => tipo === "anexo").length,
    hayBorrador: documentos.some(({ origen }) => origen === "redactado"),
    pideAnexo,
    papeles,
    faltan: [!hayContrato, pideAnexo, ...papeles.map(({ esta }) => !esta)].filter(Boolean).length,
  };
}

/** Una fila por documento que se le pide a un trabajador: en verde lo cargado, en blanco lo que falta. */
export function FilasDeDocumentos({ pedidos }: { pedidos: ReturnType<typeof documentosPedidos> }) {
  const { hayContrato, anexos, hayBorrador, pideAnexo, papeles } = pedidos;
  return (
    <>
      <fieldset className="min-w-0 space-y-2.5">
        <legend className="mb-2.5 text-13 font-medium text-texto-suave">Contrato</legend>
        <Archivo
          name="contrato"
          nombre="Contrato de trabajo"
          estado={hayContrato ? "cargado" : "falta"}
          detalle={hayContrato ? "Cargado" : "Falta"}
          accept={FORMATOS_ACEPTADOS}
        />
        <Archivo
          name="anexo"
          nombre={pideAnexo ? "Anexo firmado" : "Anexos"}
          estado={pideAnexo ? "falta" : anexos > 0 ? "cargado" : "opcional"}
          detalle={
            pideAnexo
              ? hayBorrador
                ? "Falta. El agente ya lo redactó: súbelo firmado."
                : "Falta. Es lo que corrige el problema."
              : anexos > 0
                ? `${anexos === 1 ? "1 cargado" : `${anexos} cargados`}. Puedes agregar otro.`
                : "Solo si tiene. Puedes elegir varios."
          }
          accept={FORMATOS_ACEPTADOS}
          multiple
        />
      </fieldset>
      <fieldset className="min-w-0 space-y-2.5">
        <legend className="mb-2.5 text-13 font-medium text-texto-suave">Papeles de ingreso</legend>
        {papeles.map((papel) => (
          <Archivo
            key={papel.nombre}
            name={`papel-${papel.indice}`}
            nombre={papel.nombre}
            estado={papel.esta ? "cargado" : "falta"}
            detalle={papel.esta ? "Cargado" : "Falta"}
            accept={FORMATOS_ACEPTADOS}
          />
        ))}
      </fieldset>
    </>
  );
}

export const FORMATOS = "PDF o foto JPG, PNG o WebP, hasta 10 MB cada uno.";

/** El panel para subir documentos de un trabajador sin salir de su carpeta. */
export function Subir({
  asignacionId,
  trabajador,
  documentos,
  pideAnexo = false,
  abrir = "Agregar documentos",
  variante = "secundario",
}: {
  asignacionId: string;
  trabajador: string;
  documentos: Documento[];
  /** Un problema abierto se corrige con un anexo: esa fila pasa a ser lo que falta. */
  pideAnexo?: boolean;
  abrir?: string;
  variante?: Variante;
}) {
  const pedidos = documentosPedidos(documentos, asignacionId, pideAnexo);
  const { faltan } = pedidos;

  return (
    <Dialogo
      abrir={abrir}
      variante={variante}
      forma="lateral"
      titulo={`Documentos de ${trabajador}`}
      descripcion={`${faltan === 0 ? "No falta ningún documento." : faltan === 1 ? "Falta 1 documento." : `Faltan ${faltan} documentos.`} Lo que ya está cargado aparece en verde y no hace falta subirlo de nuevo.`}
    >
      <form action={enviarDocumentos} className="space-y-6">
        <input type="hidden" name="asignacionId" value={asignacionId} />
        <input type="hidden" name="envio" value={randomUUID()} />
        <FilasDeDocumentos pedidos={pedidos} />
        <div>
          <BotonDeEnvio className={boton("principal", "grande")}>Enviar a revisión</BotonDeEnvio>
          <p className="mt-3 text-13 text-texto-suave">
            {FORMATOS} Con lo que subas, el agente revisa la carpeta completa de nuevo. El ingreso a la obra lo aprueba una persona
            de la constructora.
          </p>
        </div>
      </form>
    </Dialogo>
  );
}
