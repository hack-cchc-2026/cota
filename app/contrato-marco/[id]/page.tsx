import Link from "next/link";
import { notFound } from "next/navigation";
import { boton } from "@/app/_ui/estilos";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado } from "@/app/_ui/Pagina";
import { FALLAS_DEL_MARCO, reglasDelContrato, type FallaDelMarco } from "@/lib/marco";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import { Reglas } from "../Reglas";

export default async function ReglasDelContratoMarco({ params, searchParams }: PageProps<"/contrato-marco/[id]">) {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  const { quien } = sesion;
  const [{ id }, consulta] = await Promise.all([params, searchParams]);
  const { falla } = consulta;
  const marco = await reglasDelContrato(alcance(quien), id);
  if (!marco) notFound();

  const esContratista = quien.rol === "contratista";
  const mensaje = typeof falla === "string" && falla in FALLAS_DEL_MARCO ? FALLAS_DEL_MARCO[falla as FallaDelMarco] : null;

  return (
    <Marco sesion={sesion} lienzo>
      <Encabezado
        volver={esContratista ? { href: "/contratista/contratos", nombre: "Mis contratos" } : { href: "/trabajadores", nombre: "Trabajadores" }}
        titulo={esContratista ? `Contrato marco de ${marco.obra.nombre}` : `Contrato marco con ${marco.contratista}`}
        estado="Lo que fija el contrato entre la constructora y el contratista. Con estas reglas el agente revisa a cada trabajador."
      >
        {quien.rol === "administrador_obra" && marco.documentos.length > 0 && (
          <Link href={`/administrador/contrato-marco/${marco.id}`} className={boton("secundario")}>
            Subir otro contrato
          </Link>
        )}
      </Encabezado>

      {mensaje && (
        <Aviso tono="mal" className="mt-6">
          {mensaje}
        </Aviso>
      )}

      <div className="mt-6">
        <Reglas marco={marco} quien={quien} base={`/contrato-marco/${marco.id}`} consulta={consulta} />
      </div>
    </Marco>
  );
}
