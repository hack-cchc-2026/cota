import Link from "next/link";
import { notFound } from "next/navigation";
import { Dialogo } from "@/app/_ui/Dialogo";
import { archivo, boton, campo, campoEnLinea, enlace, rotulo } from "@/app/_ui/estilos";
import { conMayuscula, cuantos, momentoCorto } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { Estado } from "@/app/_ui/Veredicto";
import { asistenciaDelDia, diaPedido, mensajeDeFalla, type EstadoDeHoja } from "@/lib/dia";
import { FORMATOS_ACEPTADOS } from "@/lib/documentos";
import { alcance, puede } from "@/lib/permisos";
import { fechaEnChile, fechaLarga } from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";
import { subirAsistencia } from "./acciones";
import { ElegirDia } from "./Dia";
import { cruceEnFrase, Personas } from "./Personas";

const HOJA: Record<EstadoDeHoja, { punto: string; nombre: string }> = {
  en_revision: { punto: "border-[1.5px] border-texto-tenue border-r-transparent", nombre: "En revisión" },
  leida: { punto: "bg-bien", nombre: "Leída" },
  no_se_pudo: { punto: "bg-mal", nombre: "No se pudo leer" },
};

export default async function AsistenciaDelDia({ searchParams }: PageProps<"/asistencia">) {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra");
  const { obra: obraPedida, fecha: pedida, falla } = await searchParams;
  const fecha = diaPedido(pedida);
  const obraId = typeof obraPedida === "string" && obraPedida ? obraPedida : undefined;
  const dia = await asistenciaDelDia(alcance(sesion.quien), fecha, obraId);
  if (!dia && obraId) notFound();

  if (!dia) {
    return (
      <Marco sesion={sesion}>
        <Encabezado titulo="Asistencia del día" />
        <div className="mt-7">
          <Vacio>Cuando tengas una obra con contratistas, aquí verás quién entró cada día.</Vacio>
        </div>
      </Marco>
    );
  }

  const { obra, hojas, contratistas, sinContratista, deLasHojas, resumen } = dia;
  const mensaje = mensajeDeFalla(falla);
  const puedeSubir = puede(sesion.quien, "cargar_asistencia");
  // A un contratista sin nadie habilitado ni nadie en la obra no se le espera ficha.
  const seEspera = (c: (typeof contratistas)[number]) => c.habilitados > 0 || c.personas.length > 0;

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo="Asistencia del día"
        estado={`${conMayuscula(fechaLarga(fecha))} en ${obra.nombre}. ${
          resumen.personas === 0
            ? "Todavía no aparece nadie este día."
            : `${cuantos(resumen.personas, "persona aparece", "personas aparecen")} entre las fichas y la asistencia: ${cruceEnFrase(resumen)}.`
        }`}
      >
        <ElegirDia fecha={fecha} hoy={fechaEnChile()}>
          {dia.obras.length > 1 && (
            <select name="obra" aria-label="Obra" defaultValue={obra.id} className={campoEnLinea}>
              {dia.obras.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nombre}
                </option>
              ))}
            </select>
          )}
        </ElegirDia>
        {puedeSubir && (
          // La `key` cambia cuando entra una hoja nueva: así el diálogo vuelve cerrado. Si la subida
          // falla, la acción recarga la página y el error se lee arriba.
          <Dialogo
            key={hojas.length}
            abrir="Subir asistencia"
            variante="principal"
            titulo="Subir la asistencia del día"
            descripcion={`${conMayuscula(fechaLarga(fecha))}. El agente lee la hoja y la cruza con las fichas de los contratistas.`}
          >
            <form action={subirAsistencia} className="space-y-5">
              <input type="hidden" name="obraId" value={obra.id} />
              <input type="hidden" name="fecha" value={fecha} />
              <label className={rotulo}>
                De quién es la hoja
                <select name="contratoMarcoId" defaultValue="" className={campo}>
                  <option value="">Toda la obra (archivo del control de acceso)</option>
                  {contratistas.map((c) => (
                    <option key={c.contratoMarcoId} value={c.contratoMarcoId}>
                      Libro de {c.contratista}
                    </option>
                  ))}
                </select>
              </label>
              <label className={rotulo}>
                Foto del libro o archivo
                <input type="file" name="archivo" accept={FORMATOS_ACEPTADOS} required className={archivo} />
              </label>
              <button className={boton("principal")}>Subir la asistencia</button>
            </form>
          </Dialogo>
        )}
      </Encabezado>

      {mensaje && (
        <Aviso tono="mal" className="mt-7">
          {mensaje}
        </Aviso>
      )}

      <div className="mt-8 grid gap-x-12 gap-y-8 @3xl:grid-cols-2">
        <section>
          <h2 className="text-19 font-medium">La asistencia</h2>
          {hojas.length === 0 ? (
            <p className="mt-1 text-texto-suave">
              Todavía no se sube la asistencia de este día.
              {puedeSubir ? "" : " La sube el administrativo de obra."}
            </p>
          ) : (
            <ul className="mt-2 border-y border-borde">
              {hojas.map((hoja) => (
                <li key={hoja.documentoId} className="border-b border-borde py-3 last:border-b-0">
                  <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
                    <Link href={`/documentos/${hoja.documentoId}`} target="_blank" className={`font-medium ${enlace}`}>
                      {hoja.nombre}
                    </Link>
                    <Estado punto={HOJA[hoja.estado].punto}>{HOJA[hoja.estado].nombre}</Estado>
                  </div>
                  <p className="text-13 text-texto-suave">
                    Subida {momentoCorto(hoja.subidaEn)}
                    {hoja.subidaPor ? ` por ${hoja.subidaPor}` : ""}
                  </p>
                  {hoja.error && <p className="mt-1 max-w-[72ch] text-15">{hoja.error}</p>}
                </li>
              ))}
            </ul>
          )}
          {deLasHojas.length > 0 && (
            <ul className="mt-3 space-y-1 text-15">
              {deLasHojas.map((observacion) => (
                <li key={observacion.id} className="flex gap-2">
                  <span aria-hidden className="mt-[0.55em] size-2 shrink-0 rounded-full bg-ojo" />
                  <span className="max-w-[72ch]">{observacion.descripcion}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="text-19 font-medium">Las fichas de los contratistas</h2>
          <ul className="mt-2 border-y border-borde">
            {contratistas.map((c) => (
              <li
                key={c.contratoMarcoId}
                className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-borde py-3 last:border-b-0"
              >
                <span className="font-medium">{c.contratista}</span>
                {c.fichaCerradaEn ? (
                  <Estado punto="bg-bien">{`Cerrada ${momentoCorto(c.fichaCerradaEn)}`}</Estado>
                ) : seEspera(c) ? (
                  <Estado punto="bg-ojo">Sin cerrar</Estado>
                ) : (
                  <span className="text-15 text-texto-suave">Nadie con ingreso aprobado</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {contratistas
        .filter((c) => c.personas.length > 0)
        .map((contratista) => (
          <section key={contratista.contratoMarcoId} className="mt-10">
            <h2 className="text-19 font-medium">{contratista.contratista}</h2>
            <p className="mt-0.5 text-15 text-texto-suave">
              {contratista.faena ? `${conMayuscula(contratista.faena)}. ` : ""}
              {`${cuantos(contratista.resumen.personas, "persona", "personas")} este día: ${cruceEnFrase(contratista.resumen)}.`}
            </p>
            <div className="mt-4">
              <Personas personas={contratista.personas} />
            </div>
          </section>
        ))}

      {sinContratista.length > 0 && (
        <section className="mt-10">
          <h2 className="text-19 font-medium">Marcaron y no están con ningún contratista</h2>
          <div className="mt-4">
            <Personas personas={sinContratista} />
          </div>
        </section>
      )}
    </Marco>
  );
}
