import { BotonDeEnvio } from "@/app/_ui/BotonDeEnvio";
import Link from "next/link";
import { areaDeTexto, boton, enlace, rotulo } from "@/app/_ui/estilos";
import { momentoCorto } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso } from "@/app/_ui/Pagina";
import { carpetaDelTrabajador, mensajeDeFalla } from "@/lib/carpeta";
import { alcance } from "@/lib/permisos";
import { exigirTrabajador } from "@/lib/sesion";
import { firmar, objetarDocumento } from "../acciones";

export default async function Firmar({ searchParams }: PageProps<"/trabajador/firmar">) {
  const sesion = await exigirTrabajador();
  const carpeta = await carpetaDelTrabajador(alcance(sesion.quien));
  if (!carpeta) return null;
  const mensaje = mensajeDeFalla((await searchParams).falla);
  const firmados = carpeta.papeles.filter((p) => p.firmadoEn);

  return (
    <Marco sesion={sesion}>
      <Link href="/trabajador" className={`${enlace} inline-block py-2.5`}>
        Volver a mi carpeta
      </Link>
      <h1 className="mt-4 text-28 font-medium">Firmar</h1>
      <p className="mt-1.5 text-16 text-texto-suave">
        Lee cada documento antes de firmarlo. Se firman de a uno.
      </p>
      {mensaje && (
        <Aviso tono="mal" className="mt-5">
          {mensaje}
        </Aviso>
      )}
      {!carpeta.aceptado.firma_electronica && carpeta.porFirmar.length > 0 && (
        <Aviso tono="ojo" className="mt-5">
          Para firmar desde el teléfono primero tienes que aceptarlo.{" "}
          <Link href="/trabajador/bienvenida" className={enlace}>
            Ir a aceptarlo
          </Link>
        </Aviso>
      )}

      {carpeta.porFirmar.length === 0 ? (
        <p className="mt-6 text-texto-suave">No tienes documentos por firmar.</p>
      ) : (
        <ul className="mt-6 border-t border-borde">
          {carpeta.porFirmar.map((papel) => (
            <li key={papel.documentoId} className="border-b border-borde py-4">
              <p className="text-16 font-medium">{papel.nombre}</p>
              <p className="text-15 text-texto-suave">
                Te lo envió {carpeta.empleador}
                {papel.enviadoAFirmaEn ? `, ${momentoCorto(papel.enviadoAFirmaEn)}` : ""}.
                {papel.firmoElEmpleador ? " Tu empleador ya lo firmó." : ""}
              </p>
              <div className="mt-3 flex flex-wrap gap-3">
                <Link href={`/trabajador/documento/${papel.documentoId}?de=firmar`} className={boton("secundario")}>
                  Leerlo
                </Link>
                {carpeta.aceptado.firma_electronica && (
                  <form action={firmar.bind(null, papel.documentoId)}>
                    <BotonDeEnvio className={boton("principal")}>Firmar</BotonDeEnvio>
                  </form>
                )}
              </div>
              <details className="mt-3">
                <summary className={`cursor-pointer py-2.5 ${enlace}`}>No estoy de acuerdo con este documento</summary>
                <form action={objetarDocumento.bind(null, papel.documentoId)} className="mt-2">
                  <label className={rotulo}>
                    Cuéntale a tu empleador qué no está bien
                    <textarea name="comentario" required minLength={5} rows={3} className={areaDeTexto} />
                  </label>
                  <button className={`${boton("secundario")} mt-2`}>Avisarle sin firmar</button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      )}

      {firmados.length > 0 && (
        <>
          <h2 className="mt-9 text-19 font-medium">Ya firmados</h2>
          <ul className="mt-2 border-t border-borde">
            {firmados.map((papel) => (
              <li key={papel.documentoId} className="border-b border-borde py-3">
                <Link href={`/trabajador/documento/${papel.documentoId}?de=firmar`} className={`text-16 ${enlace}`}>
                  {papel.nombre}
                </Link>
                <p className="text-15 text-texto-suave">
                  Firmado {momentoCorto(papel.firmadoEn!)}.
                  {papel.copiaEnviadaA ? ` Copia a ${papel.copiaEnviadaA}.` : ""}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-8 text-13 text-texto-tenue">
        En esta demostración la firma y el envío de la copia al correo son simulados.
      </p>
    </Marco>
  );
}
