import { ArrowLeft } from "lucide-react";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { boton } from "@/app/_ui/estilos";
import { momentoCorto } from "@/app/_ui/formato";
import { db } from "@/lib/db";
import { codigoDeObra, movimientosDeFiscalizacion } from "@/lib/fiscalizacion/acceso";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import { renovarCodigoDeObra } from "../../acciones";
import { Imprimir } from "../../Imprimir";

const MOVIMIENTO: Record<string, string> = {
  ingreso_de_fiscalizacion: "Ingreso de fiscalización",
  consulta_de_fiscalizacion: "Vio la carpeta",
  descarga_de_fiscalizacion: "Descargó",
  renovar_codigo_de_fiscalizacion: "Se renovó el código",
  freno_de_fiscalizacion: "Se frenó el ingreso por demasiados intentos fallidos",
};

/**
 * La hoja de fiscalización de una obra: el código y un QR, para imprimir y dejar en la carpeta
 * o en la oficina de la obra. Debajo, solo en pantalla, quién ha entrado con él.
 */
export default async function CodigoDeFiscalizacion({ params }: PageProps<"/fiscalizacion/[obra]/codigo">) {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra");
  const { obra: obraId } = await params;
  const obra = await db.obra.findFirst({ where: { AND: [{ id: obraId }, alcance(sesion.quien).obras] }, include: { mandante: true } });
  if (!obra) notFound();

  const cabeceras = await headers();
  const origen = `${cabeceras.get("x-forwarded-proto") ?? "https"}://${cabeceras.get("x-forwarded-host") ?? cabeceras.get("host")}`;
  const codigo = await codigoDeObra(obra);
  const direccion = `${origen}/fiscalizacion`;
  const [qr, movimientos] = await Promise.all([
    QRCode.toString(`${direccion}?codigo=${codigo}`, { type: "svg", margin: 1, errorCorrectionLevel: "M" }),
    movimientosDeFiscalizacion(obra.id),
  ]);

  return (
    <div className="mx-auto max-w-3xl px-5 py-8 text-15 print:max-w-none print:px-0 print:py-0">
      <div className="mb-8 flex flex-wrap items-center gap-3 print:hidden">
        <Link href={`/fiscalizacion/${obra.id}`} className={boton("fantasma")}>
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden />
          Volver al registro
        </Link>
        <span className="grow" />
        {sesion.quien.rol === "administrador_obra" && (
          <form action={renovarCodigoDeObra.bind(null, obra.id)}>
            <button className={boton("peligro")}>Renovar el código</button>
          </form>
        )}
        <Imprimir />
      </div>

      <section className="rounded-bloque border-2 border-texto p-8 text-center">
        <p className="text-13 text-texto-suave">{obra.mandante.razonSocial}</p>
        <h1 className="mt-1 text-28 font-semibold text-balance">Acceso de fiscalización · {obra.nombre}</h1>
        <p className="mx-auto mt-3 max-w-[56ch] text-texto-suave">
          Para la Dirección del Trabajo. Desde cualquier computador o teléfono, sin llamar ni pedir permiso a nadie.
        </p>
        {/* El QR lo dibuja la librería a partir de la dirección: no trae nada escrito por una persona. */}
        <div className="mx-auto mt-6 size-56" dangerouslySetInnerHTML={{ __html: qr }} />
        <p className="mt-6 text-13 text-texto-suave">Código de la obra</p>
        <p className="mt-1 font-mono text-34 font-semibold tracking-widest">{codigo}</p>
        <ol className="mx-auto mt-6 max-w-[56ch] list-decimal space-y-1 pl-5 text-left">
          <li>
            Abra <b className="[overflow-wrap:anywhere]">{direccion}</b> o lea el código QR.
          </li>
          <li>Escriba el código de la obra y el RUT del contratista que quiere revisar.</li>
          <li>Verá, solo para leer y descargar, los documentos de los trabajadores de ese contratista en esta obra.</li>
        </ol>
        <p className="mx-auto mt-6 max-w-[56ch] text-13 text-texto-suave">
          Cada ingreso queda registrado y se avisa a la constructora y al contratista. Es un aviso, no un permiso.
        </p>
      </section>

      <section className="mt-8 print:hidden">
        <h2 className="text-19 font-semibold">Movimientos</h2>
        <p className="mt-1 max-w-[72ch] text-13 text-texto-suave">
          Con «Renovar el código» el anterior deja de servir de inmediato y hay que imprimir esta hoja de nuevo. Solo lo
          puede hacer el administrador de obra. El criterio de este acceso está por confirmar con el abogado.
        </p>
        {movimientos.length === 0 ? (
          <p className="mt-3 text-texto-suave">Nadie ha entrado todavía con este código.</p>
        ) : (
          <ul className="mt-3 border-y border-borde text-13">
            {movimientos.map((movimiento) => {
              const entrada = (movimiento.entrada ?? {}) as { nombre?: string; carpetaCompleta?: boolean };
              return (
                <li key={movimiento.id} className="flex flex-wrap justify-between gap-x-4 border-b border-borde py-2 last:border-b-0">
                  <span>
                    {MOVIMIENTO[movimiento.accion] ?? movimiento.accion}
                    {entrada.carpetaCompleta ? " la carpeta completa" : entrada.nombre ? ` «${entrada.nombre}»` : ""}
                    {movimiento.contratoMarco ? `, ${movimiento.contratoMarco.contratista.razonSocial}` : ""}
                    {movimiento.usuario ? `, por ${movimiento.usuario.nombre}` : ""}
                  </span>
                  <span className="text-texto-suave tabular-nums">{momentoCorto(movimiento.creadaEn)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
