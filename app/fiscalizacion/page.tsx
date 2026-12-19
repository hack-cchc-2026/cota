import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { boton, campo, rotulo } from "@/app/_ui/estilos";
import { Marca } from "@/app/_ui/Marca";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { db } from "@/lib/db";
import { paseActual } from "@/lib/fiscalizacion/acceso";
import { alcance } from "@/lib/permisos";
import { sesionActual, type SesionDeUsuario } from "@/lib/sesion";
import { entrarAFiscalizar } from "./acciones";

/**
 * Dos entradas en la misma dirección. La gente de la constructora prepara aquí el registro de
 * sus obras. Cualquier otra persona ve el ingreso de fiscalización: el código de la obra y el
 * RUT del contratista, sin cuenta y sin pedirle permiso a nadie.
 */
export default async function Fiscalizacion({ searchParams }: PageProps<"/fiscalizacion">) {
  const sesion = await sesionActual();
  const deLaConstructora =
    sesion?.quien.tipo === "usuario" && (sesion.quien.rol === "administrador_obra" || sesion.quien.rol === "administrativo_obra");
  if (deLaConstructora) return <Preparar sesion={sesion as SesionDeUsuario} />;

  if (await paseActual()) redirect("/fiscalizacion/dt");
  const { codigo, falla } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-12">
      <Marca className="size-9 text-primario" />
      <h1 className="mt-5 text-28 font-medium text-balance">Ingreso de fiscalización</h1>
      <p className="mt-3 text-16 text-texto-suave">
        Para la Dirección del Trabajo. Con el código de la obra y el RUT del contratista se ven, solo para leer y descargar,
        los documentos de sus trabajadores en esa obra. No hay que llamar ni pedir permiso a nadie.
      </p>
      {falla && (
        <Aviso tono="mal" className="mt-5">
          {falla === "espera"
            ? "Demasiados intentos, espera unos minutos."
            : "El código de la obra o el RUT del contratista no calzan. Revisa los dos: el código está en la hoja de fiscalización de la obra."}
        </Aviso>
      )}
      <form action={entrarAFiscalizar} className="mt-6 space-y-4">
        <label className={rotulo}>
          Código de la obra
          <input
            name="codigo"
            required
            defaultValue={typeof codigo === "string" ? codigo : ""}
            autoComplete="off"
            autoCapitalize="characters"
            placeholder="XXXX-XXXX-XXXX"
            className={campo}
          />
        </label>
        <label className={rotulo}>
          RUT del contratista
          <input name="rut" required autoComplete="off" placeholder="77.123.456-7" className={campo} />
        </label>
        <button className={boton("principal", "grande")}>Entrar</button>
      </form>
      <p className="mt-6 text-13 text-texto-suave">
        Cada ingreso queda registrado, con lo que se vea y lo que se descargue, y se avisa a la constructora y al
        contratista. Es un aviso, no un permiso. El RUT solo no basta para entrar. Criterio por confirmar con el abogado
        (Dictamen 0789/15). Demostración con datos inventados.
      </p>
    </main>
  );
}

async function Preparar({ sesion }: { sesion: SesionDeUsuario }) {
  const obras = await db.obra.findMany({ where: alcance(sesion.quien).obras, orderBy: { nombre: "asc" } });
  if (obras.length === 1) redirect(`/fiscalizacion/${obras[0]!.id}`);

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo="Preparar para fiscalización"
        estado="Elige una obra. Sale cada trabajador con su contrato, sus documentos, su asistencia contra lo pagado, sus avisos y sus casos, listo para imprimir."
      />
      {obras.length === 0 ? (
        <div className="mt-7">
          <Vacio>Cuando tengas una obra con contratistas, aquí podrás preparar su registro.</Vacio>
        </div>
      ) : (
        <ul className="mt-7 max-w-2xl border-y border-borde">
          {obras.map((obra) => (
            <li key={obra.id} className="border-b border-borde last:border-b-0">
              <Link
                href={`/fiscalizacion/${obra.id}`}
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
