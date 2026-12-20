import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { boton, campo, enlace, rotulo } from "@/app/_ui/estilos";
import { cuantos } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado } from "@/app/_ui/Pagina";
import { Plegable } from "@/app/_ui/Plegable";
import { Estado } from "@/app/_ui/Veredicto";
import { db } from "@/lib/db";
import { puestaEnMarcha } from "@/lib/obra";
import { alcance, colegasDe } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import { crearObra } from "./acciones";
import { FALLAS, type Falla } from "./fallas";

const ROL = { administrador_obra: "administrador de obra", administrativo_obra: "administrativo de obra" } as const;

export default async function CrearObra({ searchParams }: PageProps<"/administrador/obra">) {
  const sesion = await exigirUsuario("administrador_obra");
  const [{ falla }, obras, colegas] = await Promise.all([
    searchParams,
    puestaEnMarcha(alcance(sesion.quien)),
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
        volver={{ href: "/administrador", nombre: "Inicio" }}
        titulo="Puesta en marcha"
        estado="Lo que necesita cada obra para que el agente trabaje en ella: el contrato marco cargado, los contratistas usando la plataforma y una fuente de asistencia."
      />
      {mensaje && (
        <Aviso tono="mal" className="mt-7">
          {mensaje}
        </Aviso>
      )}
      {obras.map(({ obra, pasos, faltan }) => (
        <section key={obra.id} className="mt-7 max-w-3xl">
          <h2 className="text-19 font-medium">{obra.nombre}</h2>
          <p className="text-15 text-texto-suave">
            {faltan === 0 ? "Tiene todo lo que necesita." : `${cuantos(faltan, "paso pendiente", "pasos pendientes")}.`}
          </p>
          {faltan > 0 && (
            <ol className="mt-2 border-t border-borde">
              {pasos
                .filter(({ hecho }) => !hecho)
                .map((paso) => (
                  <li key={paso.nombre} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-borde py-2.5">
                    <span className="min-w-0">
                      <Link href={paso.href} className={`${enlace} inline-block py-1 max-md:py-2`}>
                        {paso.nombre}
                      </Link>
                      {paso.detalle && <span className="block text-13 text-texto-suave">{paso.detalle}</span>}
                    </span>
                    <Estado punto="bg-ojo">Pendiente</Estado>
                  </li>
                ))}
            </ol>
          )}
          {faltan < pasos.length && (
            <details className="group">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-15 text-texto-suave hover:text-texto [&::-webkit-details-marker]:hidden">
                <Estado punto="bg-bien">{cuantos(pasos.length - faltan, "paso listo", "pasos listos")}</Estado>
                <ChevronDown aria-hidden size={16} strokeWidth={1.75} className="transition-transform duration-150 group-open:rotate-180" />
              </summary>
              <ul className="border-t border-borde">
                {pasos
                  .filter(({ hecho }) => hecho)
                  .map((paso) => (
                    <li key={paso.nombre} className="flex items-baseline justify-between gap-x-6 border-b border-borde py-2.5">
                      <span className="min-w-0">{paso.nombre}</span>
                      <Estado punto="bg-bien">Listo</Estado>
                    </li>
                  ))}
              </ul>
            </details>
          )}
        </section>
      ))}

      <Plegable titulo="Crear una obra" abierto={obras.length === 0 || Boolean(mensaje)} className="mt-9 max-w-3xl">
      <p className="max-w-[60ch] text-15 text-texto-suave">
        Primero la obra y quiénes de tu empresa trabajan en ella. Después agregas a los contratistas y subes el contrato marco de cada uno.
      </p>
      <form action={crearObra} className="mt-4 max-w-xl space-y-5">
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
      </Plegable>
    </Marco>
  );
}
