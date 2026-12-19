import Link from "next/link";
import { notFound } from "next/navigation";
import { areaDeTexto, boton, cx, enlace, rotulo } from "@/app/_ui/estilos";
import { conMayuscula, fechaCorta, momentoCorto, nombreDeCampo, valorLegible } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado } from "@/app/_ui/Pagina";
import { Estado } from "@/app/_ui/Veredicto";
import { FALLAS_DEL_MARCO, reglasDelContrato, type FallaDelMarco } from "@/lib/marco";
import { alcance, puede } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import { confirmarReglas, objetarReglas } from "./acciones";

export default async function ReglasDelContratoMarco({ params, searchParams }: PageProps<"/contrato-marco/[id]">) {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  const { quien } = sesion;
  const [{ id }, { falla }] = await Promise.all([params, searchParams]);
  const marco = await reglasDelContrato(alcance(quien), id);
  if (!marco) notFound();

  const esContratista = quien.rol === "contratista";
  const miConfirmacion = esContratista ? marco.confirmadoPorContratistaEn : marco.confirmadoPorMandanteEn;
  const puedeConfirmar = puede(quien, "confirmar_reglas") && marco.reglas !== null && !miConfirmacion;
  const mensaje = typeof falla === "string" && falla in FALLAS_DEL_MARCO ? FALLAS_DEL_MARCO[falla as FallaDelMarco] : null;
  const cita = (documentoId: string | undefined) => `/documentos/${documentoId ?? marco.documentoId}`;
  const partes = [
    { nombre: "La constructora", cuando: marco.confirmadoPorMandanteEn },
    { nombre: marco.contratista, cuando: marco.confirmadoPorContratistaEn },
  ];

  return (
    <Marco sesion={sesion}>
      <Encabezado
        volver={{ href: "/trabajadores", nombre: esContratista ? "Mi gente" : "Trabajadores" }}
        titulo={esContratista ? `Contrato marco de ${marco.obra.nombre}` : `Contrato marco con ${marco.contratista}`}
        estado={
          marco.leyendo
            ? "El agente está leyendo el contrato. Vuelve en un momento."
            : marco.reglas === null
              ? "Todavía no hay un contrato marco leído."
              : `${marco.faena ? conMayuscula(marco.faena) : "Faena sin leer"}${
                  marco.fechaInicio ? `, del ${fechaCorta(marco.fechaInicio)} al ${fechaCorta(marco.fechaTermino)}` : ""
                }. Con estas reglas el agente revisa a cada trabajador.`
        }
      >
        {quien.rol === "administrador_obra" && (
          <Link href={`/administrador/contrato-marco/${marco.id}`} className={boton("secundario")}>
            {marco.documentos.length > 0 ? "Subir otro contrato" : "Subir el contrato"}
          </Link>
        )}
      </Encabezado>

      {mensaje && (
        <Aviso tono="mal" className="mt-7">
          {mensaje}
        </Aviso>
      )}
      {marco.noSePudoLeer && (
        <Aviso tono="mal" className="mt-7">
          El agente no pudo leer el último contrato que se subió. Sube el archivo de nuevo, o pide que lo intente otra vez desde
          «Agente».
        </Aviso>
      )}

      {marco.reglas && (
        <>
          <section className="mt-7 max-w-3xl">
            <h2 className="text-19 font-medium">Confirmación de las partes</h2>
            <p className="mt-0.5 max-w-[72ch] text-15 text-texto-suave">
              Cada parte revisa que el agente leyó bien el contrato y lo confirma por su lado. Si se sube otro
              contrato, se confirma de nuevo.
            </p>
            <ul className="mt-3 space-y-1.5">
              {partes.map(({ nombre, cuando }) => (
                <li key={nombre}>
                  {cuando ? (
                    <Estado punto="bg-bien">{`${nombre} confirmó el ${momentoCorto(cuando)}`}</Estado>
                  ) : (
                    <Estado punto="bg-ojo">{`${nombre} todavía no confirma`}</Estado>
                  )}
                </li>
              ))}
            </ul>
            {puedeConfirmar && (
              <form action={confirmarReglas.bind(null, marco.id)} className="mt-4">
                <button className={boton("principal")}>Confirmar que las reglas están bien leídas</button>
              </form>
            )}
            {marco.objeciones.length > 0 && (
              <ul className="mt-4 space-y-2">
                {marco.objeciones.map((objecion) => (
                  <li key={objecion.id} className="border-l-2 border-ojo pl-3">
                    <p>«{objecion.comentario}»</p>
                    <p className="text-13 text-texto-suave">
                      {objecion.quien}, {momentoCorto(objecion.cuando)}. Se le avisó a la constructora.
                    </p>
                  </li>
                ))}
              </ul>
            )}
            {esContratista && (
              <details className="mt-4">
                <summary className={cx(enlace, "cursor-pointer")}>No estoy de acuerdo con una regla</summary>
                <form action={objetarReglas.bind(null, marco.id)} className="mt-2 max-w-xl">
                  <label className={rotulo}>
                    Qué regla está mal leída y por qué
                    <textarea name="comentario" required minLength={10} maxLength={1000} rows={3} className={areaDeTexto} />
                  </label>
                  <button className={cx(boton("secundario"), "mt-2")}>Avisar a la constructora</button>
                </form>
              </details>
            )}
          </section>

          <section className="mt-9 max-w-3xl">
            <h2 className="text-19 font-medium">Lo que leyó el agente</h2>
            <dl className="mt-3 border-t border-borde">
              {marco.reglas.datos.map((dato, indice) => (
                <div key={`${dato.campo}-${indice}`} className="grid gap-x-6 gap-y-0.5 border-b border-borde py-3 @2xl:grid-cols-[14rem_minmax(0,1fr)]">
                  <dt className="text-texto-suave">{nombreDeCampo(dato.campo)}</dt>
                  <dd className="min-w-0">
                    <p>{valorLegible(dato.campo, dato.valor) || "No lo dice"}</p>
                    {dato.texto && (
                      <p className="mt-0.5 text-13 text-texto-tenue">
                        «{dato.texto}»{" "}
                        <a href={cita(dato.documentoId)} target="_blank" rel="noreferrer" className={enlace}>
                          página {dato.pagina}
                        </a>
                      </p>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {marco.reglas.condiciones.length > 0 && (
            <section className="mt-9 max-w-3xl">
              <h2 className="text-19 font-medium">Otras condiciones sobre los trabajadores</h2>
              <ul className="mt-3 border-t border-borde">
                {marco.reglas.condiciones.map((condicion, indice) => (
                  <li key={indice} className="border-b border-borde py-3">
                    <p>{condicion.resumen}</p>
                    {condicion.texto && (
                      <p className="mt-0.5 text-13 text-texto-tenue">
                        «{condicion.texto}»{" "}
                        <a href={cita(condicion.documentoId)} target="_blank" rel="noreferrer" className={enlace}>
                          página {condicion.pagina}
                        </a>
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </Marco>
  );
}
