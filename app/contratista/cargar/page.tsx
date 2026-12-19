import Link from "next/link";
import { notFound } from "next/navigation";
import { Marco } from "@/app/_ui/Marco";
import { db } from "@/lib/db";
import { FALLAS, FORMATOS_ACEPTADOS, type Falla } from "@/lib/documentos";
import { alcance } from "@/lib/permisos";
import { PAPELES_EXIGIDOS } from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";
import { enviarDocumentos } from "./acciones";

const campo = "mt-1 block w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm";
const archivo = "mt-1 block w-full text-sm text-stone-700 file:mr-3 file:rounded-md file:border-0 file:bg-stone-100 file:px-3 file:py-1.5 file:text-sm hover:file:bg-stone-200";

export default async function CargarTrabajador({ searchParams }: PageProps<"/contratista/cargar">) {
  const sesion = await exigirUsuario("contratista");
  const ver = alcance(sesion.quien);
  const { asignacion: asignacionId, falla } = await searchParams;

  const asignacion =
    typeof asignacionId === "string"
      ? await db.asignacion.findFirst({
          where: { AND: [{ id: asignacionId }, ver.asignaciones] },
          include: { trabajador: true, contratoMarco: { include: { obra: true } } },
        })
      : null;
  if (asignacionId && !asignacion) notFound();
  const contratos = await db.contratoMarco.findMany({
    where: ver.contratosMarco,
    orderBy: { creadoEn: "asc" },
    include: { obra: true },
  });
  const mensaje = typeof falla === "string" && falla in FALLAS ? FALLAS[falla as Falla] : null;

  return (
    <Marco sesion={sesion}>
      <Link href="/contratista" className="text-sm text-stone-600 hover:underline">
        ← Mi gente
      </Link>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">
        {asignacion ? `Agregar documentos de ${asignacion.trabajador.nombre}` : "Cargar trabajador"}
      </h1>
      <p className="mt-1 max-w-2xl text-stone-600">
        Sube los documentos escaneados o en foto. El agente los revisa contra el contrato marco y deja su veredicto. El
        ingreso a la obra lo aprueba una persona de la constructora.
      </p>
      {mensaje && <p className="mt-4 max-w-2xl rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">{mensaje}</p>}

      <form action={enviarDocumentos} className="mt-6 max-w-2xl space-y-5 rounded-lg border border-stone-200 bg-white p-5">
        {asignacion ? (
          <>
            <input type="hidden" name="asignacionId" value={asignacion.id} />
            <p className="text-sm text-stone-600">
              {asignacion.contratoMarco.obra.nombre} · {asignacion.contratoMarco.faena ?? "faena sin leer todavía"}
            </p>
          </>
        ) : (
          <>
            <label className="block text-sm font-medium">
              Contrato marco
              <select name="contratoMarcoId" className={campo} required>
                {contratos.map((contrato) => (
                  <option key={contrato.id} value={contrato.id}>
                    {contrato.obra.nombre} · {contrato.faena ?? "faena sin leer todavía"}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">
                Nombre completo
                <input name="nombre" className={campo} required autoComplete="off" />
              </label>
              <label className="block text-sm font-medium">
                RUT
                <input name="rut" className={campo} required placeholder="12.345.678-5" autoComplete="off" />
              </label>
            </div>
          </>
        )}

        <label className="block text-sm font-medium">
          Contrato de trabajo
          <input type="file" name="contrato" accept={FORMATOS_ACEPTADOS} required={!asignacion} className={archivo} />
        </label>
        <label className="block text-sm font-medium">
          Anexos <span className="font-normal text-stone-500">(si tiene)</span>
          <input type="file" name="anexo" accept={FORMATOS_ACEPTADOS} multiple className={archivo} />
        </label>
        {PAPELES_EXIGIDOS.map((papel, indice) => (
          <label key={papel.nombre} className="block text-sm font-medium">
            {papel.nombre}
            <input type="file" name={`papel-${indice}`} accept={FORMATOS_ACEPTADOS} className={archivo} />
          </label>
        ))}

        <div className="flex items-center gap-4 border-t border-stone-100 pt-4">
          <button className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700">
            Enviar a revisión
          </button>
          <p className="text-xs text-stone-500">PDF o foto JPG, PNG o WebP. Hasta 10 MB por archivo.</p>
        </div>
      </form>
    </Marco>
  );
}
