import Link from "next/link";
import { FilaDeCaso, TarjetaDeCaso } from "@/app/_ui/Caso";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado } from "@/app/_ui/Pagina";
import { Pildoras } from "@/app/_ui/Pildoras";
import { exigirUsuario } from "@/lib/sesion";
import { casosDeEjemplo } from "./ejemplos";

export default async function Casos({ searchParams }: PageProps<"/casos">) {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  const esContratista = sesion.quien.rol === "contratista";
  const consulta = await searchParams;

  // Simulado: los casos todavía no se guardan. Estos son de ejemplo, iguales para toda cuenta del mismo lado.
  const casos = casosDeEjemplo(esContratista ? "contratista" : "constructora");
  const abierto = casos.find(({ id }) => id === consulta.caso) ?? casos.find(({ propuesta }) => propuesta !== null) ?? casos[0];
  const documento = abierto?.documentos.find(({ id }) => id === consulta.doc) ?? null;
  const porResponder = casos.filter(({ propuesta }) => propuesta !== null).length;
  const ver = (caso: string, doc?: string) => `/casos?caso=${caso}${doc ? `&doc=${doc}` : ""}`;

  return (
    <Marco sesion={sesion} lienzo>
      <Encabezado
        titulo="Casos"
        estado={`${casos.length} casos abiertos, ${porResponder === 1 ? "1 espera" : `${porResponder} esperan`} tu respuesta. El agente se hace cargo de cada uno: dice qué hizo y qué propone. Tú decides.`}
      />

      <Aviso className="mt-6">
        Estos casos son de ejemplo, para ver la forma de la tarjeta. Todavía no salen de los datos de la obra y los botones
        no hacen nada.
      </Aviso>

      {abierto && (
        <div className={documento ? "mt-4 grid gap-4 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]" : "mt-4"}>
          <div className="grid min-w-0 content-start gap-3">
            {casos.map((caso) =>
              caso.id === abierto.id ? (
                <TarjetaDeCaso key={caso.id} caso={caso} verDocumento={(doc) => ver(caso.id, doc)} />
              ) : (
                <FilaDeCaso key={caso.id} caso={caso} href={ver(caso.id)} />
              ),
            )}
          </div>

          {documento && (
            <aside aria-label="Lo que dejó redactado el agente" className="min-w-0 @4xl:sticky @4xl:top-6 @4xl:self-start">
              <div className="flex flex-col rounded-bloque border border-borde bg-superficie p-3 @xl:p-4 @4xl:max-h-[calc(100dvh-3rem)]">
                <div className="flex items-center justify-between gap-4 px-1">
                  <h2 className="text-16 font-medium">
                    Lo que dejé redactado{" "}
                    {abierto.documentos.length > 1 && (
                      <span className="text-13 font-normal text-texto-tenue tabular-nums">{abierto.documentos.length}</span>
                    )}
                  </h2>
                  <Link
                    href={ver(abierto.id)}
                    scroll={false}
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2 text-13 text-texto-suave hover:text-texto"
                  >
                    Cerrar
                  </Link>
                </div>
                <div className="mt-1">
                  <Pildoras
                    rotulo="Documentos redactados"
                    forma="archivo"
                    activa={documento.id}
                    opciones={abierto.documentos.map(({ id, nombre }) => ({ clave: id, href: ver(abierto.id, id), nombre, nota: "Borrador" }))}
                  />
                </div>
                <p className="mt-2 px-1 text-13 text-texto-suave">Borrador redactado por el agente. Todavía no está firmado.</p>
                <div className="mt-2 flex min-h-0 flex-1 flex-col rounded-fila bg-hundido p-2 @xl:p-3">
                  <div className="min-h-0 flex-1 overflow-y-auto rounded-chico border border-borde bg-papel @max-4xl:max-h-[70dvh]">
                    <div className="mx-auto max-w-[44rem] px-6 py-7 font-papel text-16 leading-[1.7] whitespace-pre-wrap text-texto @xl:px-9 @xl:py-8">
                      {documento.texto}
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          )}
        </div>
      )}
    </Marco>
  );
}
