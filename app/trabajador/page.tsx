import { Marco } from "@/app/_ui/Marco";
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
      <h1 className="text-2xl font-semibold tracking-tight">Hola, {sesion.nombre.split(" ")[0]}</h1>
      <p className="mt-1 text-stone-600">
        {empleador?.razonSocial}
        {obras.length > 0 && ` · ${obras.map((obra) => obra.nombre).join(", ")}`}
      </p>

      <h2 className="mt-8 font-semibold">Mi carpeta</h2>
      {documentos.length === 0 ? (
        <p className="mt-2 text-stone-600">Todavía no hay documentos en tu carpeta.</p>
      ) : (
        <ul className="mt-2 divide-y divide-stone-100 rounded-lg border border-stone-200 bg-white">
          {documentos.map((documento) => (
            <li key={documento.id} className="px-4 py-3 text-sm">
              {documento.nombre}
            </li>
          ))}
        </ul>
      )}
    </Marco>
  );
}
