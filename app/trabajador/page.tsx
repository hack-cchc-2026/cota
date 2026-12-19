import { ChevronRight } from "lucide-react";
import { Marco } from "@/app/_ui/Marco";
import { enumerar } from "@/app/_ui/Pagina";
import { db } from "@/lib/db";
import { alcance } from "@/lib/permisos";
import { exigirTrabajador } from "@/lib/sesion";

export default async function InicioDeTrabajador() {
  const sesion = await exigirTrabajador();
  const ver = alcance(sesion.quien);
  const [obras, empleador, documentos] = await Promise.all([
    db.obra.findMany({ where: ver.obras }),
    db.empresa.findFirst({ where: { AND: [ver.empresas, { tipo: "contratista" }] } }),
    db.documento.findMany({ where: ver.documentos, orderBy: { creadoEn: "asc" } }),
  ]);

  return (
    <Marco sesion={sesion}>
      <h1 className="text-28 font-medium">Hola, {sesion.nombre.split(" ")[0]}</h1>
      <p className="mt-1.5 text-16 text-texto-suave">
        {empleador ? `Trabajas para ${empleador.razonSocial}` : "Todavía no tienes un empleador asignado"}
        {obras.length > 0 && ` en ${enumerar(obras.map((obra) => obra.nombre))}`}.
      </p>

      <h2 className="mt-9 text-19 font-medium">Mis documentos</h2>
      {documentos.length === 0 ? (
        <p className="mt-2 text-texto-suave">
          Aquí queda una copia de cada documento tuyo: tu contrato y los papeles que firmes. Todavía no hay ninguno.
        </p>
      ) : (
        <>
          <p className="mt-1 text-texto-suave">
            {documentos.length === 1 ? "Una copia de tu documento." : `Una copia de tus ${documentos.length} documentos.`} Toca
            uno para leerlo.
          </p>
          <ul className="mt-3 border-t border-borde">
            {documentos.map((documento) => (
              <li key={documento.id} className="border-b border-borde">
                <a
                  href={`/documentos/${documento.id}`}
                  target="_blank"
                  className="-mx-2 flex min-h-14 items-center justify-between gap-4 rounded-fila px-2 py-3 text-16 transition-colors duration-150 hover:bg-realce focus-visible:-outline-offset-2"
                >
                  {documento.nombre}
                  <ChevronRight size={20} strokeWidth={1.75} aria-hidden className="shrink-0 text-texto-tenue" />
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </Marco>
  );
}
