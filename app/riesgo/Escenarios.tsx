"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { boton, campo, cx, rotulo } from "@/app/_ui/estilos";
import { Aviso } from "@/app/_ui/Pagina";
import { Analisis } from "./Analisis";
import { Plegado, Referencia } from "./piezas";
import { conPuntos, Plata, soloNumero } from "./Plata";
import { Tribunales } from "./Tribunales";
// Directo del archivo: el índice de reglas trae código que solo corre en el servidor.
import type { CasoGuardado, RevisionDeFuentes } from "@/lib/fuentes/tipos";
import type { HechosDelMes } from "@/lib/reglas/analisis-de-retencion";
import { aproximado, DE_PARTIDA, estimarRiesgo, JUICIOS, SUPUESTOS, type ClaveDeEscenario } from "@/lib/reglas/no-retener";

export type Contratista = {
  id: string;
  nombre: string;
  obra: string;
  /** Lo que hay que retener según las propuestas. 0 si todavía falta el papel con el monto. */
  deuda: number;
  decidida: boolean;
  trabajadores: number;
  sueldoMensual: number;
  sueldoSupuesto: boolean;
  /** Con qué se responde si se puede retener. */
  hechos: HechosDelMes;
  /** El estado de pago del mes, estimado con el precio y el plazo del contrato marco. Null si el contrato no trae el precio. */
  estadoDePago: { monto: number; explicacion: string } | null;
};

const ESCENARIO: Record<ClaveDeEscenario, { nombre: string; que: string; hacer: string }> = {
  retener: {
    nombre: "Retengo y pago la deuda",
    que: "Descuentas la deuda del estado de pago y se la pagas a los trabajadores y a las instituciones previsionales. El contratista recibe el resto.",
    hacer: "Retener no basta: paga las cotizaciones antes de que haya despidos y guarda los comprobantes. Si siguen impagas, la constructora responde igual.",
  },
  deuda: {
    nombre: "Me cobran la deuda",
    que: "Le pagaste todo al contratista y él no les pagó. Los trabajadores pueden cobrarte lo mismo a ti, con reajustes e intereses.",
    hacer: "Todavía puedes retener del próximo estado de pago, si queda alguno.",
  },
  demanda: {
    nombre: "Hay despidos y demandan",
    que: `A la deuda se suman las indemnizaciones por el término del contrato, un recargo y el juicio. De cada 10 demandas por despido que llegan a sentencia, los tribunales acogen ${JUICIOS.ganaElTrabajador / 10} y rechazan ${10 - JUICIOS.ganaElTrabajador / 10}.`,
    hacer: `Evalúa un acuerdo temprano: ${JUICIOS.terminaEnAcuerdo} de cada 100 causas por despido terminan así, y un acuerdo laboral toma cerca de la mitad del tiempo que una sentencia.`,
  },
  nulidad: {
    nombre: "El despido es nulo",
    que: "Si al despedir había cotizaciones impagas, los sueldos siguen corriendo hasta que se paguen. La Corte Suprema se lo cobra también a la constructora, sin variar desde 2014, aunque haya retenido.",
    hacer: "Lo que más baja este riesgo es pagar las cotizaciones pronto, aunque el juicio siga.",
  },
};

const enMeses = (dias: number) => Math.round(dias / 30.4);
const DEMORA = [
  { valor: enMeses(JUICIOS.diasHastaElAcuerdo), nombre: "Con acuerdo" },
  { valor: DE_PARTIDA.mesesHastaElPago, nombre: "Con sentencia" },
  { valor: 18, nombre: "Se alarga" },
];

export function Escenarios({
  contratistas,
  inicial,
  esEjemplo,
  revision,
  casos,
}: {
  contratistas: Contratista[];
  inicial: string;
  esEjemplo: boolean;
  revision: RevisionDeFuentes;
  /** Juicios ya leídos, con su criterio sobre las costas. */
  casos: CasoGuardado[];
}) {
  const [id, setId] = useState(inicial);
  const contratista = contratistas.find((c) => c.id === id) ?? contratistas[0]!;
  return (
    <>
      {contratistas.length > 1 && (
        <div role="group" aria-label="Contratista" className="mt-6 flex flex-wrap gap-2">
          {contratistas.map((c) => (
            <Opcion key={c.id} elegida={c.id === contratista.id} onClick={() => setId(c.id)}>
              {c.nombre}, {c.obra}
              <span className="font-normal opacity-80">{c.deuda > 0 ? aproximado(c.deuda) : "sin monto"}</span>
            </Opcion>
          ))}
        </div>
      )}
      {/* Con otro contratista se parte de sus datos, no de lo que se cambió para el anterior. */}
      <Vista key={contratista.id} contratista={contratista} esEjemplo={esEjemplo} revision={revision} casos={casos} />
    </>
  );
}

function Vista({ contratista: c, esEjemplo, revision, casos }: { contratista: Contratista; esEjemplo: boolean; revision: RevisionDeFuentes; casos: CasoGuardado[] }) {
  const [trabajadores, setTrabajadores] = useState(c.trabajadores);
  const [cotizaciones, setCotizaciones] = useState(c.deuda);
  const [sueldos, setSueldos] = useState(0);
  const [porPagar, setPorPagar] = useState<number | null>(c.estadoDePago?.monto ?? null);
  const [sueldoMensual, setSueldoMensual] = useState(c.sueldoMensual);
  const [mesesEnLaObra, setMesesEnLaObra] = useState<number>(SUPUESTOS.mesesEnLaObra);
  const [quienes, setQuienes] = useState<"una" | "mitad" | "todas">("mitad");
  const [demora, setDemora] = useState(DEMORA[1]!.valor);
  const [elegido, setElegido] = useState<ClaveDeEscenario | null>(null);

  const todos = Math.max(1, trabajadores);
  const cuantas = [
    { clave: "una", personas: 1, nombre: "Una persona" },
    { clave: "mitad", personas: DE_PARTIDA.personas(trabajadores), nombre: "La mitad" },
    { clave: "todas", personas: todos, nombre: `Todas, ${todos}` },
  ] as const;
  const { personas } = cuantas.find(({ clave }) => clave === quienes)!;
  const deuda = sueldos + cotizaciones;
  // La explicación vale mientras la cifra sea la del contrato marco; si alguien la cambia, ya no.
  const ayudaPorPagar = c.estadoDePago && porPagar === c.estadoDePago.monto ? c.estadoDePago.explicacion : undefined;
  const escenarios = estimarRiesgo({
    sueldosImpagos: sueldos,
    cotizacionesImpagas: cotizaciones,
    porPagar,
    personas,
    sueldoMensual,
    mesesEnLaObra,
    mesesHastaElPago: demora,
  });
  const peor = escenarios.at(-1);
  const retener = escenarios[0];
  const reglas = new Set(c.hechos.hallazgos.map(({ regla }) => regla));
  // Si la ley de una parte del monto cambió, la cifra no se corrige sola: se avisa.
  const normaDe = (clave: string) => revision.fuentes.filter(({ calculo }) => (calculo as string[]).includes(clave));
  const cambiaron = peor?.partes.filter(({ clave }) => normaDe(clave).some((f) => f.revision === "cambio")) ?? [];
  const activo = escenarios.find(({ clave }) => clave === elegido) ?? peor;

  const plata = peor && retener && (
        <>
          {cambiaron.length > 0 && (
            <Aviso tono="mal">
              <p className="font-medium">Cambió la ley que se usa en este cálculo.</p>
              <p className="mt-0.5">Revisa con tu abogado antes de usar el monto: {cambiaron.map(({ concepto }) => concepto.toLowerCase()).join(", ")}.</p>
            </Aviso>
          )}
          <section aria-labelledby="conclusion">
            <h3 id="conclusion" className="text-16 font-medium">
              La plata que está en juego
            </h3>
            <dl aria-live="polite" className="mt-2 grid gap-3 @3xl:grid-cols-3">
              <Cifra
                nombre="Si no retienes, arriesgas hasta"
                monto={aproximado(peor.monto)}
                que="Lo que podrías terminar pagando tú, además de lo que ya le pagaste al contratista."
                tono="mal"
              />
              <Cifra
                nombre="Si retienes y pagas la deuda"
                monto={aproximado(deuda)}
                que={
                  retener.monto > 0
                    ? `No alcanza con lo que le debes al contratista: tendrías que poner ${aproximado(retener.monto)}.`
                    : porPagar === null
                      ? "Sale de lo que le ibas a pagar al contratista, si todavía alcanza. Anota abajo cuánto queda."
                      : "Sale de lo que le ibas a pagar al contratista. No pones plata extra."
                }
              />
              <Cifra nombre="Te ahorras hasta" monto={aproximado(peor.ahorro)} que="La diferencia entre lo que arriesgas y lo que pones tú si retienes y pagas." tono="bien" />
            </dl>
            <p className="mt-2 max-w-[76ch] text-15 text-texto-suave">
              Es una estimación: puede que nadie demande.{" "}
              {c.decidida && "La retención ya está aprobada, pero el ahorro existe solo cuando se pagan los sueldos y las cotizaciones."}
            </p>
          </section>
        </>
  );

  return (
    <div className="mt-6 grid gap-4">
      <Analisis
        nombre={`${c.nombre}, ${c.obra}`}
        hechos={c.hechos}
        revision={revision}
        deuda={{ sueldos, cotizaciones }}
        plata={plata}
        porPagar={porPagar}
        cambiarPorPagar={setPorPagar}
        origenPorPagar={ayudaPorPagar}
        accion={
          !esEjemplo && (
            <Link href="/propuestas" className={boton("principal")}>
              {c.decidida ? "Ver la retención" : "Decidir la retención"}
            </Link>
          )
        }
      />
      {!peor || !retener || !activo ? (
        <Aviso>
          <p className="font-medium">Todavía no se sabe cuánto debe {c.nombre}.</p>
          <p className="mt-0.5 text-texto-suave">Falta el papel con el monto. Puedes escribir uno abajo, en Cambiar los datos, para ver los escenarios.</p>
        </Aviso>
      ) : (
          <section aria-labelledby="escenarios" className="rounded-bloque border border-borde bg-superficie p-5 @3xl:p-7">
            <h2 id="escenarios" className="text-19 font-medium">
              ¿Qué puede pasar?
            </h2>
            <div className="mt-4 grid gap-x-10 gap-y-6 @4xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
              <div className="grid content-start gap-2">
                {escenarios.map(({ clave, monto, ahorro }) => (
                  <button
                    key={clave}
                    type="button"
                    aria-pressed={clave === activo.clave}
                    onClick={() => setElegido(clave)}
                    className={cx(
                      "cursor-pointer rounded-fila border px-4 py-3 text-left transition-colors duration-150",
                      clave === activo.clave ? "border-primario bg-primario-suave" : "border-borde hover:bg-realce",
                    )}
                  >
                    <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <span className="font-medium">{ESCENARIO[clave].nombre}</span>
                      <span className="font-medium tabular-nums">{monto > 0 ? aproximado(monto) : "Sin costo extra"}</span>
                    </span>
                    {ahorro > 0 && <span className="block text-15 text-texto-suave">Reteniendo y pagando te ahorras {aproximado(ahorro)}</span>}
                    <span aria-hidden className="mt-2 block h-2 overflow-hidden rounded-full bg-hundido">
                      <span
                        style={{ width: `${(monto / peor.monto) * 100}%` }}
                        className={cx("block h-full rounded-full transition-[width] duration-300 ease-salida", clave === "retener" ? "bg-bien" : "bg-mal")}
                      />
                    </span>
                  </button>
                ))}
              </div>
              <div aria-live="polite" className="rounded-fila bg-hundido p-5">
                <p className="text-19 font-medium">{ESCENARIO[activo.clave].nombre}</p>
                <p className="mt-2">{ESCENARIO[activo.clave].que}</p>
                <p className="mt-4 text-13 font-medium">Qué conviene hacer</p>
                <p className="mt-0.5 text-texto-suave">{ESCENARIO[activo.clave].hacer}</p>
              </div>
            </div>

            <div className="mt-7 grid gap-x-10 gap-y-5 border-t border-borde pt-5 @3xl:grid-cols-2">
              <Pregunta titulo="¿Cuánta gente demanda?">
                {cuantas.map((o) => (
                  <Opcion key={o.clave} elegida={quienes === o.clave} onClick={() => setQuienes(o.clave)}>
                    {o.nombre}
                  </Opcion>
                ))}
              </Pregunta>
              <Pregunta titulo="¿Cuánto demora?">
                {DEMORA.map((o) => (
                  <Opcion key={o.valor} elegida={demora === o.valor} onClick={() => setDemora(o.valor)}>
                    {o.nombre} <span className="font-normal opacity-80">{o.valor} meses</span>
                  </Opcion>
                ))}
              </Pregunta>
            </div>
          </section>
      )}

      <Tribunales
        caso={{
          cotizaciones: cotizaciones > 0 || sueldos === 0,
          sueldos: sueldos > 0 || reglas.has("dias_sin_pagar"),
          sinCertificado: reglas.has("falta_f30_1") || reglas.has("papel_no_corresponde"),
        }}
        guardados={casos}
        fuentes={revision.fuentes}
        conectada={revision.sentencias !== "sin_conectar"}
      />

      <Plegado titulo="Cambiar los datos" abierto={c.deuda === 0}>
        <div className="grid gap-4 @2xl:grid-cols-2 @4xl:grid-cols-3">
          <Plata nombre="Cotizaciones impagas" valor={cotizaciones} cambiar={setCotizaciones} />
          <Plata nombre="Sueldos impagos" valor={sueldos} cambiar={setSueldos} />
          <Plata nombre="Lo que falta pagarle al contratista" valor={porPagar} cambiar={setPorPagar} ayuda={ayudaPorPagar ?? "Vacío: se supone que alcanza"} alVaciar={() => setPorPagar(null)} />
          <Plata
            nombre="Sueldo bruto promedio"
            valor={sueldoMensual}
            cambiar={setSueldoMensual}
            ayuda={c.sueldoSupuesto ? "Estimado: no hay sueldos registrados" : "Promedio de los contratos registrados"}
          />
          <label className={rotulo}>
            Trabajadores del contratista en la obra
            <input inputMode="numeric" value={trabajadores} onChange={(e) => setTrabajadores(Math.min(9999, soloNumero(e.target.value)))} className={campo} />
            <span className="mt-1 block font-normal text-texto-suave">Los que tienen aprobado el ingreso</span>
          </label>
          <label className={rotulo}>
            Meses que lleva la gente en la obra
            <input inputMode="numeric" value={mesesEnLaObra} onChange={(e) => setMesesEnLaObra(Math.min(600, soloNumero(e.target.value)))} className={campo} />
            <span className="mt-1 block font-normal text-texto-suave">Estimado: cámbialo si lo sabes</span>
          </label>
        </div>
      </Plegado>

      {activo && (
        <Plegado titulo="De dónde sale este número">
          <p className="font-medium">{ESCENARIO[activo.clave].nombre}</p>
          {activo.partes.length === 0 ? (
            <p className="mt-1 text-texto-suave">No agrega costo: la deuda se paga con plata que ya era del contratista.</p>
          ) : (
            <ul className="mt-2 max-w-3xl">
              {activo.partes.map(({ clave, concepto, monto, fuente }) => (
                <li key={concepto} className="flex items-baseline justify-between gap-6 border-b border-borde py-2 last:border-b-0">
                  <span className="min-w-0">
                    {concepto}
                    <span className="block text-13 text-texto-suave">
                      {fuente}
                      {normaDe(clave).some((f) => f.revision === "cambio") && <span className="font-medium text-mal"> Cambió: hay que revisarla.</span>}
                    </span>
                  </span>
                  <span className="shrink-0 tabular-nums">{conPuntos(monto)}</span>
                </li>
              ))}
            </ul>
          )}
          {activo.partes.length > 0 && (
            <Plegado titulo="Ver la ley de cada monto" liviano>
              <div className="grid gap-2">
                {revision.fuentes
                  .filter(({ calculo }) => activo.partes.some(({ clave }) => (calculo as string[]).includes(clave)))
                  .map((f) => (
                    <Referencia key={f.clave} fuente={f} />
                  ))}
              </div>
              <p className="mt-3 text-13 text-texto-suave">
                {revision.leyes === "al_dia"
                  ? "Comparadas hoy con LeyChile."
                  : revision.leyes === "sin_respuesta"
                    ? "Hoy LeyChile no respondió: se usa la copia guardada."
                    : "La revisión automática en LeyChile todavía no está conectada: se usa la copia guardada."}
              </p>
            </Plegado>
          )}
          <p className="mt-4 max-w-[72ch] text-13 text-texto-suave">
            La duración viene de 86.942 causas laborales ordinarias resueltas entre 2023 y 2025 (Universidad Diego Portales, 2026). Quién gana y
            las costas, de 43.565 sentencias por despido entre 2015 y 2025 (Observatorio Judicial, 2026). Ninguno de los dos estudios separa la
            subcontratación. El interés de {SUPUESTOS.tasaAnual} % al año y los {aproximado(SUPUESTOS.defensa)} de defensa son montos estimados, no datos
            de la obra. Que el despido nulo alcance a la constructora consta en los fallos de la Corte Suprema roles 38.399-2024 y 45.107-2026.
          </p>
        </Plegado>
      )}

      <p className="max-w-[80ch] px-1 text-13 text-texto-suave">
        Es una estimación para ayudar a decidir, no una predicción ni una asesoría legal. El monto real depende de cada contrato, de la prueba y de lo
        que resuelva el tribunal. No incluye multas ni las cotizaciones que se sigan acumulando. Retener cubre la deuda que consta en los papeles, siempre
        que se pague a quien corresponde; lo que pague de más la constructora se lo puede cobrar al contratista. No descarta otros juicios: si hay despidos por otro motivo, puede responder igual por las indemnizaciones.
      </p>
    </div>
  );
}

function Opcion({ elegida, onClick, children }: { elegida: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={elegida}
      onClick={onClick}
      className={cx(
        "inline-flex min-h-10 cursor-pointer flex-wrap items-center gap-x-2 rounded-full border px-4 py-1.5 text-left text-15 font-medium transition-colors duration-150",
        elegida ? "border-primario bg-primario text-sobre-primario" : "border-borde-fuerte bg-superficie hover:bg-hundido",
      )}
    >
      {children}
    </button>
  );
}

function Pregunta({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={titulo}>
      <p className="font-medium">{titulo}</p>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Cifra({ nombre, monto, que, tono }: { nombre: string; monto: string; que: string; tono?: "bien" | "mal" }) {
  return (
    <div className={cx("rounded-fila px-4 py-4", tono === "mal" ? "bg-mal-suave" : tono === "bien" ? "bg-bien-suave" : "bg-hundido")}>
      <dt className="text-15 font-medium">{nombre}</dt>
      <dd className="mt-1 text-28 font-medium tabular-nums">{monto}</dd>
      <dd className="mt-1 text-15">{que}</dd>
    </div>
  );
}
