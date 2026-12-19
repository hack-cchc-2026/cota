import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Marco } from "@/app/_ui/Marco";
import { Encabezado, Vacio } from "@/app/_ui/Pagina";
import { db } from "@/lib/db";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

export default async function Expedientes() {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra");
  const obras = await db.obra.findMany({ where: alcance(sesion.quien).obras, orderBy: { nombre: "asc" } });
  if (obras.length === 1) redirect(`/expediente/${obras[0]!.id}`);

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo="Expediente"
        estado={
          obras.length === 0
            ? "Todavía no tienes obras."
            : "Elige una obra para ver los documentos de cada trabajador: qué está al día y qué falta."
        }
      />
      {obras.length === 0 ? (
        <div className="mt-7">
          <Vacio>Cuando tengas una obra con contratistas, aquí verás su expediente.</Vacio>
        </div>
      ) : (
        <ul className="mt-7 max-w-2xl border-y border-borde">
          {obras.map((obra) => (
            <li key={obra.id} className="border-b border-borde last:border-b-0">
              <Link
                href={`/expediente/${obra.id}`}
                className="-mx-3 flex min-h-14 items-center justify-between gap-4 rounded-fila px-3 font-medium transition-colors duration-150 hover:bg-realce"
              >
                {obra.nombre}
                <ChevronRight size={16} strokeWidth={1.75} aria-hidden className="shrink-0 text-texto-tenue" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Marco>
  );
}
