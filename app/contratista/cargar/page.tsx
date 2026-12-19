import Link from "next/link";
import { notFound } from "next/navigation";
import { archivo, boton, campo, rotulo } from "@/app/_ui/estilos";
import { conMayuscula } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { db } from "@/lib/db";
import { FALLAS, FORMATOS_ACEPTADOS, type Falla } from "@/lib/documentos";
import { alcance } from "@/lib/permisos";
import { PAPELES_EXIGIDOS } from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";
import { enviarDocumentos } from "./acciones";

const opcional = <span className="font-normal text-texto-tenue"> (si tiene)</span>;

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
  const faena = (contrato: { faena: string | null }) => (contrato.faena ? conMayuscula(contrato.faena) : "Faena sin leer todavía");

  return (
    <Marco sesion={sesion}>
      <Encabezado
        volver={
          asignacion
            ? { href: `/legajo/${asignacion.id}`, nombre: asignacion.trabajador.nombre }
            : { href: "/contratista", nombre: "Mi gente" }
        }
        titulo={asignacion ? `Agregar documentos de ${asignacion.trabajador.nombre}` : "Cargar trabajador"}
        estado={
          asignacion
            ? `${faena(asignacion.contratoMarco)} en ${asignacion.contratoMarco.obra.nombre}. El agente vuelve a revisar el legajo completo con lo que subas.`
            : "Sube su contrato y sus papeles, escaneados o en foto. El agente los revisa contra el contrato marco y deja su veredicto."
        }
      />
      {mensaje && (
        <Aviso tono="mal" className="mt-7">
          {mensaje}
        </Aviso>
      )}

      {!asignacion && contratos.length === 0 ? (
        <div className="mt-7">
          <Vacio>Para cargar un trabajador necesitas un contrato marco con una constructora. Todavía no tienes ninguno.</Vacio>
        </div>
      ) : (
        <form action={enviarDocumentos} className="mt-7 max-w-xl space-y-7">
          {asignacion ? (
            <input type="hidden" name="asignacionId" value={asignacion.id} />
          ) : (
            <fieldset className="space-y-5">
              <legend className="text-16 font-medium">El trabajador</legend>
              <label className={rotulo}>
                Contrato marco
                <select name="contratoMarcoId" className={campo} required>
                  {contratos.map((contrato) => (
                    <option key={contrato.id} value={contrato.id}>
                      {contrato.obra.nombre}, {faena(contrato).toLowerCase()}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid gap-5 @lg:grid-cols-2">
                <label className={rotulo}>
                  Nombre completo
                  <input name="nombre" className={campo} required autoComplete="off" />
                </label>
                <label className={rotulo}>
                  RUT
                  <input name="rut" className={campo} required placeholder="12.345.678-5" autoComplete="off" />
                </label>
              </div>
            </fieldset>
          )}

          <fieldset className="space-y-5">
            <legend className="text-16 font-medium">{asignacion ? "Documentos nuevos" : "Sus documentos"}</legend>
            <p className="-mt-3 text-texto-suave">PDF o foto JPG, PNG o WebP. Hasta 10 MB por archivo.</p>
            <label className={rotulo}>
              Contrato de trabajo
              <input type="file" name="contrato" accept={FORMATOS_ACEPTADOS} required={!asignacion} className={archivo} />
            </label>
            <label className={rotulo}>
              Anexos{opcional}
              <input type="file" name="anexo" accept={FORMATOS_ACEPTADOS} multiple className={archivo} />
            </label>
            {PAPELES_EXIGIDOS.map((papel, indice) => (
              <label key={papel.nombre} className={rotulo}>
                {papel.nombre}
                <input type="file" name={`papel-${indice}`} accept={FORMATOS_ACEPTADOS} className={archivo} />
              </label>
            ))}
          </fieldset>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <button className={boton("principal")}>Enviar a revisión</button>
            <Link href={asignacion ? `/legajo/${asignacion.id}` : "/contratista"} className={boton("fantasma")}>
              Cancelar
            </Link>
          </div>
          <p className="max-w-[72ch] text-13 text-texto-suave">
            El ingreso a la obra lo aprueba una persona de la constructora, no el agente.
          </p>
        </form>
      )}
    </Marco>
  );
}
