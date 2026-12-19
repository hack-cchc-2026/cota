import { boton, campo, rotulo } from "@/app/_ui/estilos";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado } from "@/app/_ui/Pagina";
import { db } from "@/lib/db";
import { colegasDe } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import { crearObra } from "./acciones";
import { FALLAS, type Falla } from "./fallas";

const ROL = { administrador_obra: "administrador de obra", administrativo_obra: "administrativo de obra" } as const;

export default async function CrearObra({ searchParams }: PageProps<"/administrador/obra">) {
  const sesion = await exigirUsuario("administrador_obra");
  const [{ falla }, colegas] = await Promise.all([
    searchParams,
    db.usuario.findMany({
      where: { AND: [colegasDe(sesion.quien), { id: { not: sesion.quien.usuarioId } }] },
      orderBy: { nombre: "asc" },
      select: { id: true, nombre: true, rol: true },
    }),
  ]);
  const mensaje = typeof falla === "string" && falla in FALLAS ? FALLAS[falla as Falla] : null;

  return (
    <Marco sesion={sesion}>
      <Encabezado
        volver={{ href: "/administrador", nombre: "Obras" }}
        titulo="Crear una obra"
        estado="Primero la obra y quiénes de tu empresa trabajan en ella. Después agregas a los contratistas y subes el contrato marco de cada uno."
      />
      {mensaje && (
        <Aviso tono="mal" className="mt-7">
          {mensaje}
        </Aviso>
      )}
      <form action={crearObra} className="mt-7 max-w-xl space-y-5">
        <label className={rotulo}>
          Nombre de la obra
          <input name="nombre" required minLength={3} maxLength={120} placeholder="Edificio Torre B" className={campo} />
        </label>
        <label className={rotulo}>
          Dirección (opcional)
          <input name="direccion" maxLength={200} className={campo} />
        </label>
        {colegas.length > 0 && (
          <fieldset>
            <legend className="text-15 font-medium">Quiénes de tu empresa trabajan en esta obra</legend>
            <p className="text-13 text-texto-suave">Solo ellos y tú van a verla.</p>
            <ul className="mt-2 space-y-1.5">
              {colegas.map((colega) => (
                <li key={colega.id}>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" name="colega" value={colega.id} defaultChecked />
                    <span>
                      {colega.nombre}, {ROL[colega.rol as keyof typeof ROL]}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        )}
        <button className={boton("principal")}>Crear la obra</button>
      </form>
    </Marco>
  );
}
