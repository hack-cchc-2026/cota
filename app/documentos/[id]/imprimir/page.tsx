import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { rutConPuntos } from "@/app/_ui/formato";
import { hojaDe, sePuedeImprimir } from "@/app/_ui/hoja";
import { textoDe } from "@/app/legajo/[id]/datos";
import { db } from "@/lib/db";
import { alcance } from "@/lib/permisos";
import { PAPEL_DE_AUSENCIA } from "@/lib/reglas";
import { inicioDe, sesionActual } from "@/lib/sesion";
import { Imprimir } from "./Imprimir";

const LINEA = "______________________";

// El título de la pestaña es el nombre con que se guarda el PDF.
export async function generateMetadata({ params }: PageProps<"/documentos/[id]/imprimir">): Promise<Metadata> {
  const sesion = await sesionActual();
  if (!sesion) return {};
  const { id } = await params;
  const documento = await db.documento.findFirst({ where: { AND: [{ id }, alcance(sesion.quien).documentos] }, select: { nombre: true } });
  return documento ? { title: documento.nombre } : {};
}

/**
 * Un contrato o un anexo listo para imprimir y firmar en papel: en la hoja va solo el documento y
 * el espacio para las firmas, sin menú ni botones. Lo firmado se sube después a la carpeta.
 */
export default async function HojaParaFirmar({ params, searchParams }: PageProps<"/documentos/[id]/imprimir">) {
  const sesion = await sesionActual();
  if (!sesion) redirect(inicioDe(sesion));
  const { id } = await params;
  const { abrir } = await searchParams;
  const documento = await db.documento.findFirst({
    where: { AND: [{ id }, alcance(sesion.quien).documentos] },
    include: {
      asignacion: { include: { trabajador: true, contratoMarco: { include: { contratista: true } } } },
      contratoMarco: { include: { contratista: true } },
    },
  });
  if (!documento || !sePuedeImprimir(documento)) notFound();
  const texto = await textoDe(documento);
  if (texto === null) notFound();

  const { titulo, cuerpo } = hojaDe(texto, documento.tipo);
  const empleador = (documento.contratoMarco ?? documento.asignacion?.contratoMarco)?.contratista;
  const trabajador = documento.asignacion?.trabajador;
  const firmantes = [
    {
      quien: "Empleador",
      lineas: [
        empleador ? empleador.razonSocial : `Empresa: ${LINEA}`,
        empleador ? `RUT ${rutConPuntos(empleador.rut)}` : `RUT: ${LINEA}`,
        `Representante: ${LINEA}`,
      ],
    },
    {
      quien: "Trabajador",
      lineas: [
        trabajador ? trabajador.nombre : `Nombre: ${LINEA}`,
        trabajador?.rut ? `RUT ${rutConPuntos(trabajador.rut)}` : `RUT: ${LINEA}`,
      ],
    },
  ];

  return (
    <main className="min-h-dvh bg-hundido px-4 py-6 print:bg-transparent print:p-0">
      <div className="mx-auto flex max-w-[21cm] flex-wrap items-center justify-between gap-x-6 gap-y-3 pb-4 print:hidden">
        <p className="max-w-[60ch] text-15 text-texto-suave">
          En la hoja va solo el documento y el espacio para las firmas. Cuando esté firmado, {documento.papel === PAPEL_DE_AUSENCIA ? "sube una foto en «Permisos y faltas»." : "súbelo a la carpeta del trabajador."}
        </p>
        <Imprimir alEntrar={abrir === "1"} />
      </div>

      <article className="mx-auto max-w-[21cm] rounded-chico border border-borde bg-papel px-[2.2cm] py-[2cm] font-papel text-texto print:max-w-none print:rounded-none print:border-0 print:bg-transparent print:p-0">
        <h1 className="text-center text-19 font-semibold uppercase tracking-wide">{titulo}</h1>
        <div className="mt-8 text-[11.5pt] leading-[1.65] whitespace-pre-wrap">{cuerpo}</div>

        <section aria-label="Firmas" className="mt-20 break-inside-avoid">
          <div className="grid grid-cols-2 gap-x-14">
            {firmantes.map(({ quien, lineas }) => (
              <div key={quien}>
                <div className="h-24" />
                <div className="border-t border-texto pt-2 text-[10.5pt] leading-[1.6]">
                  <p className="font-semibold">Firma del {quien.toLowerCase()}</p>
                  {lineas.map((linea) => (
                    <p key={linea}>{linea}</p>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-12 text-[10.5pt]">Fecha de la firma: ______ de ____________________ de ________</p>
        </section>
      </article>
    </main>
  );
}
