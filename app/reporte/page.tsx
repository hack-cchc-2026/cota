import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { boton } from "@/app/_ui/estilos";
import { cuantos, momentoCorto } from "@/app/_ui/formato";
import { Imprimir } from "@/app/fiscalizacion/Imprimir";
import { Luz } from "@/app/obras/Semaforo";
import { nombreDelMes, pesos } from "@/lib/reglas";
import { montosEnRiesgo, NOTA_DE_RIESGO } from "@/lib/riesgo";
import { cuentaDelSemaforo, semaforoDe, type Medidas } from "@/lib/semaforo";
import { exigirUsuario } from "@/lib/sesion";

const porcentaje = (parte: number, total: number) => (total > 0 ? `${Math.round((parte / total) * 100)} %` : "sin gente");

function cierreDe({ cierre }: Medidas): string {
  if (!cierre.exigible) return "Nadie trabajó ese mes";
  if (cierre.diasSinCotizar > 0) return `${cuantos(cierre.diasSinCotizar, "trabajador", "trabajadores")} con días sin cotizar`;
  if (cierre.faltan.length === 0) return "Completo";
  return `Falta ${cierre.faltan.join(" y ")}${cierre.plazoVencido ? ", plazo vencido" : ", en plazo"}`;
}

function vencimientosDe({ vencidos, porVencer }: Medidas): string {
  const partes = [vencidos > 0 && cuantos(vencidos, "vencido", "vencidos"), porVencer > 0 && `${porVencer} por vencer`].filter(Boolean);
  return partes.length > 0 ? partes.join(", ") : "Al día";
}

/**
 * El mes de la constructora en una página, para imprimir: por obra, cada contratista con su
 * semáforo, su gente en regla, el cierre del mes, lo que vence, sus casos y lo retenido. Todo
 * sale del semáforo: aquí no se calcula nada nuevo.
 */
export default async function Reporte() {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra");
  const [obras, riesgos] = await Promise.all([semaforoDe(sesion.quien), montosEnRiesgo(sesion.quien)]);
  const enRiesgo = Object.values(riesgos).reduce((total, riesgo) => total + riesgo.monto, 0);
  const contratistas = obras.flatMap((obra) => obra.contratistas);
  const periodo = contratistas[0]?.medidas.cierre.periodo;
  const cuenta = cuentaDelSemaforo(obras);
  const trabajadores = contratistas.reduce((total, c) => total + c.medidas.trabajadores, 0);
  const enRegla = contratistas.reduce((total, c) => total + c.medidas.enRegla, 0);
  const retenido = contratistas.reduce((total, c) => total + c.medidas.montoRetenido, 0);
  const sinCierre = contratistas.filter((c) => c.medidas.cierre.exigible && c.medidas.cierre.faltan.length > 0);
  const porResolver = contratistas.filter((c) => c.motivos.length > 0);

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 text-15 print:max-w-none print:px-0 print:py-0 print:text-13">
      <div className="mb-8 flex flex-wrap items-center gap-3 print:hidden">
        <Link href="/obras" className={boton("fantasma")}>
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden />
          Volver a todas las obras
        </Link>
        <span className="grow" />
        <Imprimir />
      </div>

      <header className="border-b-2 border-texto pb-4">
        <p className="text-13 text-texto-suave">Reporte del mes para la constructora</p>
        <h1 className="mt-1 text-28 font-semibold text-balance">{sesion.empresa}</h1>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-13">
          {periodo && (
            <>
              <dt className="text-texto-suave">Cierre revisado</dt>
              <dd>{nombreDelMes(periodo)}</dd>
            </>
          )}
          <dt className="text-texto-suave">Trabajadores y papeles</dt>
          <dd>Como están hoy</dd>
          <dt className="text-texto-suave">Generado</dt>
          <dd className="tabular-nums">
            {momentoCorto(new Date())}, por {sesion.nombre}
          </dd>
          <dt className="text-texto-suave">Fuente</dt>
          <dd>Lo registrado en la plataforma a esa hora, con datos inventados para la demostración.</dd>
        </dl>
      </header>

      <section aria-labelledby="resumen" className="mt-6 break-inside-avoid">
        <h2 id="resumen" className="text-19 font-semibold">
          Resumen
        </h2>
        <ul className="mt-2 grid gap-1">
          <li>
            {cuantos(obras.length, "obra", "obras")} y {cuantos(contratistas.length, "contratista", "contratistas")}. {cuenta.frase}
          </li>
          <li>
            {trabajadores === 0
              ? "No hay trabajadores registrados."
              : `${enRegla} de ${cuantos(trabajadores, "trabajador está", "trabajadores están")} en regla (${porcentaje(enRegla, trabajadores)}).`}
          </li>
          <li>
            {sinCierre.length === 0
              ? "Ningún contratista debe papeles del cierre del mes."
              : `${cuantos(sinCierre.length, "contratista debe", "contratistas deben")} papeles del cierre del mes: ${sinCierre.map((c) => c.contratista).join(", ")}.`}
          </li>
          <li>{retenido > 0 ? `Hay ${pesos(retenido)} retenidos en estados de pago.` : "No hay plata retenida."}</li>
          <li>
            {enRiesgo > 0
              ? `Monto en riesgo estimado: ${pesos(enRiesgo)}. ${NOTA_DE_RIESGO}`
              : "Sin monto en riesgo estimado: no hay días trabajados sin cotizar registrados para ese mes."}
          </li>
        </ul>
      </section>

      {obras.map((obra) => (
        <section key={obra.id} aria-labelledby={`obra-${obra.id}`} className="mt-8 break-inside-avoid">
          <h2 id={`obra-${obra.id}`} className="text-19 font-semibold">
            {obra.nombre}
          </h2>
          {obra.responsables.length > 0 && (
            <p className="mt-0.5 text-13 text-texto-suave">Administración de obra: {obra.responsables.join(" y ")}</p>
          )}
          {obra.contratistas.length === 0 ? (
            <p className="mt-2 text-texto-suave">Sin contratistas todavía.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[40rem] border-collapse text-left text-13 print:min-w-0">
                <thead>
                  <tr className="border-b border-borde-fuerte text-texto-suave">
                    <th className="py-2 pr-3 font-medium">Contratista</th>
                    <th className="py-2 pr-3 font-medium">Semáforo</th>
                    <th className="py-2 pr-3 font-medium">En regla</th>
                    <th className="py-2 pr-3 font-medium">Cierre del mes</th>
                    <th className="py-2 pr-3 font-medium">Vencimientos</th>
                    <th className="py-2 pr-3 font-medium">Casos abiertos</th>
                    <th className="py-2 pr-3 text-right font-medium">En riesgo (estimado)</th>
                    <th className="py-2 text-right font-medium">Retenido</th>
                  </tr>
                </thead>
                <tbody>
                  {obra.contratistas.map(({ contratoMarcoId, contratista, faena, color, medidas }) => (
                    <tr key={contratoMarcoId} className="border-b border-borde align-top">
                      <td className="py-2 pr-3">
                        <span className="font-medium">{contratista}</span>
                        {faena && <span className="block text-texto-suave">{faena.toLowerCase()}</span>}
                      </td>
                      <td className="py-2 pr-3">
                        <Luz color={color} />
                      </td>
                      <td className="py-2 pr-3 tabular-nums">
                        {medidas.enRegla} de {medidas.trabajadores}
                        <span className="block text-texto-suave">{porcentaje(medidas.enRegla, medidas.trabajadores)}</span>
                      </td>
                      <td className="py-2 pr-3">{cierreDe(medidas)}</td>
                      <td className="py-2 pr-3">{vencimientosDe(medidas)}</td>
                      <td className="py-2 pr-3 tabular-nums">
                        {medidas.casosEsperando + medidas.casosEscalados}
                        {medidas.casosEscalados > 0 && <span className="block text-texto-suave">{cuantos(medidas.casosEscalados, "escalado", "escalados")}</span>}
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums">
                        {(riesgos[contratoMarcoId]?.monto ?? 0) > 0 ? pesos(riesgos[contratoMarcoId]!.monto) : "—"}
                      </td>
                      <td className="py-2 text-right tabular-nums">{medidas.montoRetenido > 0 ? pesos(medidas.montoRetenido) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ))}

      {porResolver.length > 0 && (
        <section aria-labelledby="por-resolver" className="mt-8 break-inside-avoid">
          <h2 id="por-resolver" className="text-19 font-semibold">
            Lo que hay que resolver
          </h2>
          <ul className="mt-2 grid gap-2">
            {porResolver.map((c) => (
              <li key={c.contratoMarcoId}>
                <span className="font-medium">{c.contratista}:</span> {c.motivos.map((m) => m.frase).join(" ")}
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-8 max-w-[72ch] text-13 text-texto-suave">
        El semáforo lo calcula la plataforma con reglas fijas. Esas reglas están por confirmar con el abogado: este
        reporte ordena lo registrado, no es una conclusión legal.
      </p>
    </div>
  );
}
