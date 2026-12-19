import Link from "next/link";
import { boton, cx } from "@/app/_ui/estilos";
import { Marco } from "@/app/_ui/Marco";
import { Encabezado, Vacio } from "@/app/_ui/Pagina";
import { EstadoDelContrato, Reglas } from "@/app/contrato-marco/Reglas";
import { db } from "@/lib/db";
import { reglasDelContrato } from "@/lib/marco";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

export default async function MisContratos({ searchParams }: PageProps<"/contratista/contratos">) {
  const sesion = await exigirUsuario("contratista");
  const ver = alcance(sesion.quien);
  const propios = await db.contratoMarco.findMany({ where: ver.contratosMarco, orderBy: { creadoEn: "asc" }, select: { id: true } });
  const contratos = (await Promise.all(propios.map(({ id }) => reglasDelContrato(ver, id)))).filter((contrato) => contrato !== null);
  const consulta = await searchParams;
  const [unico] = contratos;

  return (
    <Marco sesion={sesion} lienzo>
      <Encabezado
        titulo="Mis contratos"
        estado="Lo que fija cada contrato marco con la constructora. De ahí salen las reglas con que el agente revisa a tu gente."
      />

      {contratos.length === 0 && (
        <div className={cx("mt-6 rounded-bloque border border-borde bg-superficie p-2")}>
          <Vacio>Todavía no tienes un contrato marco con una constructora.</Vacio>
        </div>
      )}

      {/* Con un solo contrato se abre de una vez, con el documento al lado. Con varios, cada uno en su pantalla. */}
      {contratos.length === 1 && unico ? (
        <div className="mt-6">
          <Reglas marco={unico} quien={sesion.quien} base="/contratista/contratos" consulta={consulta} />
        </div>
      ) : (
        contratos.map((contrato) => (
          <div key={contrato.id} className="mt-6">
            <EstadoDelContrato marco={contrato} quien={sesion.quien}>
              <Link href={`/contrato-marco/${contrato.id}`} className={boton("secundario")}>
                Ver el contrato y sus reglas
              </Link>
            </EstadoDelContrato>
          </div>
        ))
      )}
    </Marco>
  );
}
