import Link from "next/link";
import type { ReactNode } from "react";
import { boton, cx, enlace } from "@/app/_ui/estilos";
import { conMayuscula, cuantos, diaCorto, juntar, momentoCorto, nombreDeRegla } from "@/app/_ui/formato";
import type { Persona } from "@/app/_ui/Gente";
import { PAPELES_EXIGIDOS } from "@/lib/reglas";
import { Evidencia } from "@/lib/tipos";
import { z } from "zod";

export type Campo = { rotulo: string; valor: ReactNode };

/** Una parte del detalle con su título y cuántos son: «No pueden entrar 3». */
export function Grupo({ titulo, cuenta, punto, children }: { titulo: string; cuenta: number; punto: string; children: ReactNode }) {
  return (
    <section className="border-t border-borde">
      <h3 className="flex items-center gap-2.5 bg-hundido px-5 py-2 text-15 font-medium">
        <span aria-hidden className={cx("size-2 shrink-0 rounded-full", punto)} />
        <span className="min-w-0 flex-1">{titulo}</span>
        <span className="tabular-nums">{cuenta}</span>
      </h3>
      {children}
    </section>
  );
}

/** Los datos de una ficha, siempre en el mismo orden: el rótulo a un lado y lo que dice al otro. */
export function Campos({ campos }: { campos: (Campo | false | null | undefined)[] }) {
  return (
    <dl className="grid gap-x-5 gap-y-0.5 text-15 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:gap-y-1.5">
      {campos.map(
        (campo) =>
          campo && (
            <div key={campo.rotulo} className="contents">
              <dt className="text-texto-suave max-sm:mt-1.5 max-sm:text-13">{campo.rotulo}</dt>
              <dd className="min-w-0 text-pretty whitespace-pre-line">{campo.valor}</dd>
            </div>
          ),
      )}
    </dl>
  );
}

/** Una persona, un contrato o un pago, con todos sus datos y su propia acción. */
export function Ficha({
  titulo,
  bajo,
  accion,
  children,
}: {
  titulo: string;
  bajo?: string;
  accion?: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className="border-t border-borde px-5 py-4 first:border-t-0">
      <div className="mb-2.5 flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <h4 className="text-16 font-medium">{titulo}</h4>
          {bajo && <p className="text-13 text-texto-suave">{bajo}</p>}
        </div>
        {accion}
      </div>
      {children}
    </li>
  );
}

type Hallazgo = Persona["hallazgos"][number];

/** Lo que el contratista tiene que entregar, sin el «pedir» con que el agente se lo anota a sí mismo. */
function arregloDe({ arregloTipo, arregloResumen }: Hallazgo, documento: string | undefined): string | null {
  if (arregloTipo === "pedir_firma") return `${documento ?? "El documento"}, con la firma que falta.`;
  if (!arregloResumen) return null;
  return `${conMayuscula(arregloResumen.replace(/^Pedir (al contratista )?/i, "")).replace(/\.$/, "")}.`;
}

/** Un problema por regla: qué falla, qué dice el documento y cómo se corrige. */
function Problemas({ persona, avisos }: { persona: Persona; avisos: Date[] }) {
  const porRegla = Map.groupBy(persona.hallazgos, ({ regla }) => regla);
  const nombreDe = (id: string | null) => persona.documentos.find((documento) => documento.id === id)?.nombre;
  const ultimo = avisos[0];
  const quien: Campo = {
    rotulo: "Quién corrige",
    valor: `${persona.contratista}.${
      ultimo
        ? avisos.length === 1
          ? ` El agente le avisó el ${diaCorto(ultimo)}.`
          : ` El agente le avisó ${avisos.length} veces, la última el ${diaCorto(ultimo)}.`
        : ""
    }`,
  };
  if (porRegla.size === 0) {
    return <Campos campos={[{ rotulo: "Qué falla", valor: persona.veredictoRazon ?? "El detalle está en su legajo." }, quien]} />;
  }
  return (
    <div className="space-y-4">
      {[...porRegla].map(([regla, grupo], indice) => {
        const evidencias = grupo.flatMap((hallazgo) => z.array(Evidencia).safeParse(hallazgo.evidencias).data ?? []);
        const citas = evidencias.filter((evidencia) => evidencia.clase === "cita");
        const ausencias = evidencias.filter((evidencia) => evidencia.clase === "ausencia");
        const arreglos = [...new Set(grupo.map((hallazgo) => arregloDe(hallazgo, evidencias.map(({ documentoId }) => nombreDe(documentoId)).find(Boolean))))];
        return (
          <Campos
            key={regla}
            campos={[
              {
                rotulo: "Qué falla",
                valor: (
                  <>
                    <b className="block font-medium">{nombreDeRegla(regla)}</b>
                    {juntar(grupo.map(({ descripcion }) => descripcion))}
                  </>
                ),
              },
              citas.length > 0 && {
                rotulo: "Dónde lo dice",
                valor: citas.map(({ texto, documentoId, pagina }) => (
                  <span key={`${documentoId}-${texto}`} className="block">
                    «{texto}»{" "}
                    <span className="text-texto-suave">
                      ({nombreDe(documentoId) ?? "registro de la obra"}, página {pagina})
                    </span>
                  </span>
                )),
              },
              ausencias.length > 0 && { rotulo: "Qué falta", valor: `${ausencias.map(({ falta }) => falta).join(", ")}.` },
              arreglos.some(Boolean) && { rotulo: "Cómo se corrige", valor: arreglos.filter(Boolean).join(" ") },
              indice === porRegla.size - 1 && quien,
            ]}
          />
        );
      })}
    </div>
  );
}

const VerLegajo = ({ id }: { id: string }) => (
  <Link href={`/legajo/${id}`} className={boton("secundario", "chico")}>
    Ver legajo
  </Link>
);

const oficio = ({ funcion }: Persona) => (funcion ? conMayuscula(funcion) : "Función sin leer");

/** Quienes no pueden entrar, cada uno con su problema completo. */
export function Detenidos({ gente, avisosDe }: { gente: Persona[]; avisosDe: (persona: Persona) => Date[] }) {
  return (
    <ul>
      {gente.map((persona) => (
        <Ficha key={persona.id} titulo={persona.trabajador.nombre} accion={<VerLegajo id={persona.id} />} bajo={`${oficio(persona)}, ${persona.obra}`}>
          <Problemas persona={persona} avisos={avisosDe(persona)} />
        </Ficha>
      ))}
    </ul>
  );
}

/** A quienes no se les ha cargado nada: a todos les falta lo mismo, así que se dice una vez por contratista. */
export function SinPapeles({ gente }: { gente: Persona[] }) {
  return [...Map.groupBy(gente, ({ contratoMarcoId }) => contratoMarcoId)].map(([id, suya]) => (
    <Grupo key={id} titulo={`${suya[0]!.contratista}, ${suya[0]!.obra}`} cuenta={suya.length} punto="bg-borde-fuerte">
      <div className="px-5 py-4">
        <Campos
          campos={[
            {
              rotulo: suya.length === 1 ? "Le falta" : "A cada uno le falta",
              valor: (
                <ul className="list-disc pl-4 marker:text-texto-tenue">
                  {["Contrato de trabajo", ...PAPELES_EXIGIDOS.map(({ nombre }) => nombre)].map((papel) => (
                    <li key={papel}>{papel}</li>
                  ))}
                </ul>
              ),
            },
            { rotulo: "Quién lo carga", valor: `${suya[0]!.contratista}.` },
            {
              rotulo: cuantos(suya.length, "trabajador", "trabajadores"),
              valor: (
                <ul className="gap-x-6 sm:columns-2">
                  {suya.map((persona) => (
                    <li key={persona.id} className="break-inside-avoid pb-1">
                      <Link href={`/legajo/${persona.id}`} className={enlace}>
                        {persona.trabajador.nombre}
                      </Link>
                    </li>
                  ))}
                </ul>
              ),
            },
          ]}
        />
      </div>
    </Grupo>
  ));
}

/** Quienes tienen todo revisado y solo esperan que el administrativo apruebe. */
export function PorAprobar({ gente }: { gente: Persona[] }) {
  return (
    <ul className="border-t border-borde">
      {gente.map((persona) => (
        <Ficha
          key={persona.id}
          titulo={persona.trabajador.nombre}
          accion={<VerLegajo id={persona.id} />}
          bajo={`${oficio(persona)}, ${persona.contratista}, ${persona.obra}`}
        >
          <Campos
            campos={[
              { rotulo: "Resultado", valor: persona.veredictoRazon ?? "Sin observaciones." },
              { rotulo: "Papeles revisados", valor: `${persona.documentos.map(({ nombre }) => nombre).join(", ")}.` },
              persona.veredictoEn && { rotulo: "Revisado", valor: `${momentoCorto(persona.veredictoEn)}.` },
              { rotulo: "Qué falta", valor: "Que el administrativo de obra apruebe el ingreso." },
            ]}
          />
        </Ficha>
      ))}
    </ul>
  );
}

/** Los que el agente está leyendo en este momento. */
export function EnRevision({ gente }: { gente: Persona[] }) {
  return (
    <ul className="border-t border-borde">
      {gente.map((persona) => (
        <Ficha
          key={persona.id}
          titulo={persona.trabajador.nombre}
          accion={<VerLegajo id={persona.id} />}
          bajo={`${oficio(persona)}, ${persona.contratista}, ${persona.obra}`}
        >
          <Campos
            campos={[
              { rotulo: "Papeles subidos", valor: `${persona.documentos.map(({ nombre }) => nombre).join(", ")}.` },
              { rotulo: "Qué falta", valor: "Que el agente termine de leerlos. El resultado aparece solo." },
            ]}
          />
        </Ficha>
      ))}
    </ul>
  );
}
