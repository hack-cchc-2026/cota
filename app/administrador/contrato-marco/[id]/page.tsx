import Link from "next/link";
import { notFound } from "next/navigation";
import { Marco } from "@/app/_ui/Marco";
import { db } from "@/lib/db";
import { FALLAS, FORMATOS_ACEPTADOS, type Falla } from "@/lib/documentos";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import { subirContratoMarco } from "./acciones";

export default async function SubirContratoMarco({ params, searchParams }: PageProps<"/administrador/contrato-marco/[id]">) {
  const sesion = await exigirUsuario("administrador_obra");
  const ver = alcance(sesion.quien);
  const [{ id }, { falla }] = await Promise.all([params, searchParams]);
  const marco = await db.contratoMarco.findFirst({
    where: { AND: [{ id }, ver.contratosMarco] },
    include: { obra: true, contratista: true },
  });
  if (!marco) notFound();
  const mensaje = typeof falla === "string" && falla in FALLAS ? FALLAS[falla as Falla] : null;

  return (
    <Marco sesion={sesion}>
      <Link href="/administrador" className="text-sm text-stone-600 hover:underline">
        ← Tus obras
      </Link>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">Contrato marco con {marco.contratista.razonSocial}</h1>
      <p className="mt-1 max-w-2xl text-stone-600">
        {marco.obra.nombre}. Sube el contrato firmado: el agente extrae la obra, la faena, el plazo y las condiciones, y
        las deja para que las dos partes las confirmen.
        {marco.reglas !== null && " Si subes uno nuevo, reemplaza las reglas actuales y hay que confirmarlas otra vez."}
      </p>
      {mensaje && <p className="mt-4 max-w-2xl rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">{mensaje}</p>}

      <form
        action={subirContratoMarco.bind(null, marco.id)}
        className="mt-6 max-w-2xl space-y-5 rounded-lg border border-stone-200 bg-white p-5"
      >
        <label className="block text-sm font-medium">
          Contrato marco
          <input
            type="file"
            name="contrato"
            accept={FORMATOS_ACEPTADOS}
            required
            className="mt-1 block w-full text-sm text-stone-700 file:mr-3 file:rounded-md file:border-0 file:bg-stone-100 file:px-3 file:py-1.5 file:text-sm hover:file:bg-stone-200"
          />
        </label>
        <div className="flex items-center gap-4 border-t border-stone-100 pt-4">
          <button className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700">
            Subir y leer
          </button>
          <p className="text-xs text-stone-500">PDF o foto JPG, PNG o WebP. Hasta 10 MB.</p>
        </div>
      </form>
    </Marco>
  );
}
