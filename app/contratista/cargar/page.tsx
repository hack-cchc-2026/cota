import { CalendarRange, MapPin, PaintRoller, PenLine } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { boton, campo, rotulo } from "@/app/_ui/estilos";
import { conMayuscula, fechaCorta } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import { documentosPedidos, FilasDeDocumentos, FORMATOS } from "@/app/legajo/[id]/Subir";
import { db } from "@/lib/db";
import { FALLAS, type Falla } from "@/lib/documentos";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import { enviarDocumentos } from "./acciones";

// Lo que pasa con un trabajador desde que se cargan sus documentos hasta que entra a la obra.
const PASOS = [
  ["Subes su contrato y sus papeles", "Escaneados o en foto. Puedes agregar lo que falte después."],
  ["El agente los revisa", "Los compara con el contrato marco y te dice qué corregir, con la cita del documento."],
  ["La constructora aprueba el ingreso", "Lo decide una persona, no el agente. Recién ahí puede entrar a la obra."],
] as const;

export default async function CargarTrabajador({ searchParams }: PageProps<"/contratista/cargar">) {
  const sesion = await exigirUsuario("contratista");
  const ver = alcance(sesion.quien);
  const { asignacion: asignacionId, falla } = await searchParams;

  const asignacion =
    typeof asignacionId === "string"
      ? await db.asignacion.findFirst({
          where: { AND: [{ id: asignacionId }, ver.asignaciones] },
          include: {
            trabajador: true,
            contratoMarco: { include: { obra: true } },
            documentos: { where: ver.documentos },
          },
        })
      : null;
  if (asignacionId && !asignacion) notFound();
  const contratos = await db.contratoMarco.findMany({
    where: ver.contratosMarco,
    orderBy: { creadoEn: "asc" },
    include: { obra: true },
  });
  const mensaje = typeof falla === "string" && falla in FALLAS ? FALLAS[falla as Falla] : null;
  const faena = (contrato: { faena: string | null }) => (contrato.faena ? conMayuscula(contrato.faena) : "Faena sin leer todavía");
  const pedidos = documentosPedidos(asignacion?.documentos ?? [], asignacion?.id ?? null);
  // Lo que el agente compara: con un trabajador elegido, su contrato marco; si no, todos los del contratista.
  const marcos = asignacion ? [asignacion.contratoMarco] : contratos;

  if (!asignacion && contratos.length === 0) {
    return (
      <Marco sesion={sesion}>
        <Encabezado volver={{ href: "/trabajadores", nombre: "Mi gente" }} titulo="Cargar trabajador" />
        <div className="mt-7">
          <Vacio>Para cargar un trabajador necesitas un contrato marco con una constructora. Todavía no tienes ninguno.</Vacio>
        </div>
      </Marco>
    );
  }

  return (
    <Marco sesion={sesion} lienzo>
      <Encabezado
        volver={
          asignacion
            ? { href: `/legajo/${asignacion.id}`, nombre: asignacion.trabajador.nombre }
            : { href: "/trabajadores", nombre: "Mi gente" }
        }
        titulo={asignacion ? `Documentos de ${asignacion.trabajador.nombre}` : "Cargar trabajador"}
        estado={
          asignacion
            ? `${faena(asignacion.contratoMarco)} en ${asignacion.contratoMarco.obra.nombre}.`
            : "Sube su contrato y sus papeles. El agente los revisa y te dice si puede entrar o qué falta."
        }
      />
      {mensaje && (
        <Aviso tono="mal" className="mt-6">
          {mensaje}
        </Aviso>
      )}

      <div className="mt-6 grid items-start gap-4 @5xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <form action={enviarDocumentos} className="grid min-w-0 gap-4">
          {asignacion ? (
            <input type="hidden" name="asignacionId" value={asignacion.id} />
          ) : (
            <Tarjeta id="trabajador" titulo="El trabajador">
              <div className="grid gap-5 pb-3 @2xl:grid-cols-2">
                <label className={rotulo}>
                  Nombre completo
                  <input name="nombre" className={campo} required autoComplete="off" />
                </label>
                <label className={rotulo}>
                  RUT
                  <input name="rut" className={campo} required placeholder="12.345.678-5" autoComplete="off" />
                </label>
                {contratos.length > 1 ? (
                  <label className={`${rotulo} @2xl:col-span-2`}>
                    Obra y faena
                    <select name="contratoMarcoId" className={campo} required>
                      {contratos.map((contrato) => (
                        <option key={contrato.id} value={contrato.id}>
                          {contrato.obra.nombre}, {faena(contrato).toLowerCase()}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <input type="hidden" name="contratoMarcoId" value={contratos[0]!.id} />
                )}
              </div>
            </Tarjeta>
          )}

          <Tarjeta
            id="documentos"
            titulo="Sus documentos"
            detalle={
              asignacion
                ? pedidos.faltan === 0
                  ? "No falta ninguno. Sube uno solo si cambió."
                  : `${pedidos.faltan === 1 ? "Falta 1 documento" : `Faltan ${pedidos.faltan} documentos`}. Lo que ya está cargado aparece en verde.`
                : "El contrato de trabajo es obligatorio. Los papeles de ingreso los puedes subir ahora o después."
            }
          >
            <div className="space-y-5 pt-1 pb-3">
              <FilasDeDocumentos pedidos={pedidos} />
              <p className="text-13 text-texto-suave">{FORMATOS}</p>
            </div>
          </Tarjeta>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
            <button className={boton("principal", "grande")}>Enviar a revisión</button>
            <Link href={asignacion ? `/legajo/${asignacion.id}` : "/trabajadores"} className={boton("fantasma", "grande")}>
              Cancelar
            </Link>
          </div>
        </form>

        <div className="grid min-w-0 gap-4">
          {marcos.map((contrato) => (
            <Tarjeta
              key={contrato.id}
              id={`revisa-${contrato.id}`}
              titulo="Lo que el agente va a revisar"
              detalle="Si el contrato de trabajo no calza con esto, el trabajador queda sin poder entrar."
            >
              <ul className="pb-2">
                {(
                  [
                    [MapPin, "Lugar de trabajo", contrato.obra.direccion ? `${contrato.obra.nombre}, ${contrato.obra.direccion}` : contrato.obra.nombre],
                    [PaintRoller, "Faena", faena(contrato)],
                    [
                      CalendarRange,
                      "Fechas",
                      contrato.fechaInicio && contrato.fechaTermino
                        ? `Dentro del plazo del contrato marco: del ${fechaCorta(contrato.fechaInicio)} al ${fechaCorta(contrato.fechaTermino)}`
                        : "Dentro del plazo del contrato marco",
                    ],
                    [PenLine, "Firmas", "La del trabajador y la de tu empresa"],
                  ] as const
                ).map(([Icono, nombre, valor]) => (
                  <li key={nombre} className="flex gap-3 border-b border-borde py-3 last:border-b-0">
                    <Icono aria-hidden size={18} strokeWidth={1.75} className="mt-0.5 shrink-0 text-texto-tenue" />
                    <span className="min-w-0">
                      <span className="block text-13 text-texto-suave">{nombre}</span>
                      <span className="block font-medium">{valor}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Tarjeta>
          ))}

          <Tarjeta id="despues" titulo="Qué pasa después">
            <ol className="pb-2">
              {PASOS.map(([paso, detalle], indice) => (
                <li key={paso} className="flex gap-3 border-b border-borde py-3 last:border-b-0">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-hundido text-13 font-medium tabular-nums">
                    {indice + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-medium">{paso}</span>
                    <span className="block text-15 text-texto-suave">{detalle}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Tarjeta>
        </div>
      </div>
    </Marco>
  );
}
