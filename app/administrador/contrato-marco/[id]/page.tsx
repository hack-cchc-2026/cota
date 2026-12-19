import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { archivo, boton, rotulo } from "@/app/_ui/estilos";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado } from "@/app/_ui/Pagina";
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
      <Encabezado
        volver={{ href: "/administrador", nombre: "Obras" }}
        titulo={`Contrato marco con ${marco.contratista.razonSocial}`}
        estado={
          marco.reglas === null
            ? `Todavía no hay un contrato marco leído para ${marco.obra.nombre}.`
            : `${marco.obra.nombre} ya tiene reglas leídas. Si subes otro contrato, las reemplaza y las dos partes las confirman otra vez.`
        }
      />
      {mensaje && (
        <Aviso tono="mal" className="mt-7">
          {mensaje}
        </Aviso>
      )}

      <form action={subirContratoMarco.bind(null, marco.id)} className="mt-7 max-w-xl space-y-6">
        <input type="hidden" name="envio" value={randomUUID()} />
        <label className={rotulo}>
          Contrato marco firmado
          <input type="file" name="contrato" accept={FORMATOS_ACEPTADOS} required className={archivo} />
          <span className="mt-1.5 block font-normal text-texto-suave">PDF o foto JPG, PNG o WebP. Hasta 10 MB.</span>
        </label>
        <p className="max-w-[72ch] text-texto-suave">
          El agente extrae la obra, la faena, el plazo y las condiciones, cada una con su cita, y las deja para que
          las dos partes las confirmen.
        </p>
        <button className={boton("principal")}>Subir y leer</button>
      </form>
    </Marco>
  );
}
