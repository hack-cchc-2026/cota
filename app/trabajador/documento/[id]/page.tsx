import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { boton } from "@/app/_ui/estilos";
import { momentoCorto } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { textoDe } from "@/app/legajo/[id]/datos";
import { db } from "@/lib/db";
import { alcance } from "@/lib/permisos";
import { exigirTrabajador } from "@/lib/sesion";
import { tituloDelDocumento } from "../../titulo";

// El archivo sale por /documentos/<id>; aquí se lee en el teléfono, con la forma de la carpeta.
export default async function LeerDocumento({ params, searchParams }: PageProps<"/trabajador/documento/[id]">) {
  const sesion = await exigirTrabajador();
  const { id } = await params;
  const documento = await db.documento.findFirst({ where: { AND: [{ id }, alcance(sesion.quien).documentos] } });
  if (!documento) notFound();
  const texto = await textoDe(documento);
  const deFirmar = (await searchParams).de === "firmar";
  const archivo = `/documentos/${documento.id}`;

  return (
    <Marco sesion={sesion}>
      <Link
        href={deFirmar ? "/trabajador/firmar" : "/trabajador"}
        className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-fila px-2 text-15 text-texto-suave hover:text-texto"
      >
        <ChevronLeft size={20} strokeWidth={1.75} aria-hidden />
        {deFirmar ? "Volver a firmar" : "Volver a mi carpeta"}
      </Link>
      <h1 className="mt-3 text-22 font-medium text-balance">{tituloDelDocumento(documento)}</h1>
      <p className="mt-1 text-15 text-texto-suave">
        {documento.origen === "redactado" ? "Redactado" : "Subido"} el {momentoCorto(documento.creadoEn)}.
      </p>

      <div className="mt-5 rounded-fila bg-hundido p-2">
        {texto !== null ? (
          <div className="rounded-chico border border-borde bg-papel px-5 py-6 font-papel text-16 leading-[1.7] whitespace-pre-wrap text-texto">
            {texto}
          </div>
        ) : documento.mime?.startsWith("image/") ? (
          <img src={archivo} alt={tituloDelDocumento(documento)} className="w-full rounded-chico object-contain" />
        ) : documento.mime === "application/pdf" ? (
          <iframe src={archivo} title={tituloDelDocumento(documento)} className="h-[70dvh] w-full rounded-chico bg-papel" />
        ) : (
          <p className="px-4 py-8 text-15 text-texto-suave">Este documento no tiene un archivo para mostrar.</p>
        )}
      </div>

      {(documento.mime?.startsWith("image/") || documento.mime === "application/pdf") && (
        <a href={archivo} target="_blank" rel="noreferrer" className={`${boton("secundario")} mt-4`}>
          Abrir el archivo completo
        </a>
      )}
    </Marco>
  );
}
