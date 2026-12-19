import Link from "next/link";
import { redirect } from "next/navigation";
import { Marco } from "@/app/_ui/Marco";
import { db } from "@/lib/db";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

export default async function Expedientes() {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra");
  const obras = await db.obra.findMany({ where: alcance(sesion.quien).obras, orderBy: { nombre: "asc" } });
  if (obras.length === 1) redirect(`/expediente/${obras[0]!.id}`);

  return (
    <Marco sesion={sesion}>
      <h1 className="text-2xl font-semibold tracking-tight">Expediente por obra</h1>
      {obras.length === 0 ? (
        <p className="mt-2 text-stone-600">Todavía no tienes obras.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {obras.map((obra) => (
            <li key={obra.id}>
              <Link href={`/expediente/${obra.id}`} className="text-sky-700 underline">
                {obra.nombre}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Marco>
  );
}
