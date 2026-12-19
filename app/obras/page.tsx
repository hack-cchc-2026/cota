import Link from "next/link";
import { boton, cx, enlace } from "@/app/_ui/estilos";
import { Marco } from "@/app/_ui/Marco";
import { Encabezado, Vacio } from "@/app/_ui/Pagina";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import { semaforoDe, type Color, type ObraConSemaforo } from "@/lib/semaforo";
import { exigirUsuario } from "@/lib/sesion";

const COLOR: Record<Color, { punto: string; nombre: string; suave: string }> = {
  rojo: { punto: "bg-mal", nombre: "Rojo", suave: "bg-mal-suave" },
  amarillo: { punto: "bg-ojo", nombre: "Amarillo", suave: "bg-ojo-suave" },
  verde: { punto: "bg-bien", nombre: "Verde", suave: "bg-bien-suave" },
};

const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Los números que respaldan el color, en una línea. */
function respaldo({ medidas }: ObraConSemaforo["contratistas"][number]): string {
  const partes = [`${medidas.enRegla} de ${medidas.trabajadores} en regla`];
  if (medidas.vencidos) partes.push(cuantos(medidas.vencidos, "vencido", "vencidos"));
  if (medidas.porVencer) partes.push(`${medidas.porVencer} por vencer`);
  if (medidas.cierre.exigible) {
    partes.push(medidas.cierre.faltan.length ? `cierre: falta ${medidas.cierre.faltan.length === 2 ? "F30-1 y cotizaciones" : medidas.cierre.faltan[0]}` : "cierre completo");
  }
  if (medidas.casosEsperando + medidas.casosEscalados) {
    partes.push(cuantos(medidas.casosEsperando + medidas.casosEscalados, "caso esperando", "casos esperando"));
  }
  if (medidas.retenciones) partes.push(cuantos(medidas.retenciones, "retención", "retenciones"));
  return partes.join(" · ");
}

function Luz({ color }: { color: Color }) {
  return (
    <span className={cx("inline-flex h-6 shrink-0 items-center gap-1.5 justify-self-start rounded-full px-2.5 text-13 font-medium", COLOR[color].suave)}>
      <span aria-hidden className={cx("size-2 rounded-full", COLOR[color].punto)} />
      {COLOR[color].nombre}
    </span>
  );
}

/**
 * Todas las obras de la constructora en un solo lugar, con un semáforo por contratista: el color,
 * por qué, quién responde por la obra y adónde ir para resolverlo. El contratista ve solo el suyo.
 */
export default async function Obras() {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  const esContratista = sesion.quien.rol === "contratista";
  const obras = await semaforoDe(sesion.quien);
  const contratistas = obras.flatMap((o) => o.contratistas);
  const en = (color: Color) => contratistas.filter((c) => c.color === color).length;
  const conteo = (["rojo", "amarillo", "verde"] as const)
    .filter((color) => en(color) > 0)
    .map((color) => `${en(color)} en ${color}`)
    .join(", ");

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo={esContratista ? "Mi semáforo" : "Todas las obras"}
        estado={
          esContratista
            ? "Cómo te ve la constructora en cada obra, y qué hacer para quedar en verde."
            : `${cuantos(obras.length, "obra", "obras")} y ${cuantos(contratistas.length, "contratista", "contratistas")}${conteo ? `: ${conteo}` : ""}. Primero lo que hay que resolver.`
        }
      />

      {obras.length === 0 && (
        <div className="mt-6">
          <Vacio>Todavía no hay obras a tu cargo.</Vacio>
        </div>
      )}

      <div className="mt-6 grid gap-4">
        {obras
          .toSorted((a, b) => orden(b.color) - orden(a.color))
          .map((obra) => (
            <Tarjeta
              key={obra.id}
              id={`obra-${obra.id}`}
              titulo={obra.nombre}
              punto={COLOR[obra.color].punto}
              detalle={[
                obra.responsables.length > 0 &&
                  `${obra.responsables.length === 1 ? "Responsable" : "Responsables"}: ${obra.responsables.join(" y ")}, administración de obra`,
                obra.administrativos.length > 0 && `${obra.administrativos.join(" y ")}, administrativo`,
              ]
                .filter(Boolean)
                .join(" · ")}
              accion={
                esContratista ? undefined : (
                  <Link href={`/expediente/${obra.id}`} className={boton("secundario", "chico")}>
                    Expediente
                  </Link>
                )
              }
            >
              {obra.contratistas.length === 0 ? (
                <p className="py-3 text-15 text-texto-suave">Sin contratistas todavía.</p>
              ) : (
                <ul>
                  {obra.contratistas
                    .toSorted((a, b) => orden(b.color) - orden(a.color))
                    .map((c) => (
                      <li key={c.contratoMarcoId} className="grid gap-2 border-b border-borde py-3.5 last:border-b-0 @2xl:grid-cols-[6.5rem_minmax(0,1fr)_auto] @2xl:items-start">
                        <Luz color={c.color} />
                        <div className="min-w-0">
                          <p className="font-medium">
                            {c.contratista}
                            {c.faena && <span className="font-normal text-texto-suave">, {c.faena.toLowerCase()}</span>}
                          </p>
                          <p className="mt-0.5 text-15 text-texto">{c.motivo}</p>
                          {c.motivos.length > 1 && (
                            <ul className="mt-1 grid gap-0.5 text-13 text-texto-suave">
                              {c.motivos.slice(1).map((m) => (
                                <li key={m.frase}>
                                  <Link href={m.href} className={enlace}>
                                    {m.frase}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          )}
                          <p className="mt-1 text-13 text-texto-tenue tabular-nums">{respaldo(c)}</p>
                        </div>
                        {c.motivos[0] && (
                          <Link href={c.motivos[0].href} className={cx(boton(c.color === "rojo" ? "principal" : "secundario", "chico"), "justify-self-start")}>
                            Resolver
                          </Link>
                        )}
                      </li>
                    ))}
                </ul>
              )}
            </Tarjeta>
          ))}
      </div>

      <p className="mt-6 max-w-[72ch] text-13 text-texto-suave">
        El color lo calcula la plataforma con reglas fijas, sin el agente: rojo si hay plata retenida, papeles del cierre
        vencidos, días sin cotizar, contratos vencidos de gente que trabaja o casos escalados; amarillo si algo vence en 7
        días, falta revisar o corregir papeles, o un caso espera respuesta. Las reglas están por confirmar con el abogado.
      </p>
    </Marco>
  );
}

const orden = (color: Color) => ({ rojo: 2, amarillo: 1, verde: 0 })[color];
