import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { db } from "@/lib/db";
import { resumenDeFiscalizacion } from "@/lib/fiscalizacion";
import { cierreDelMes, periodoPedido } from "@/lib/mes";
import { alcance, puede } from "@/lib/permisos";
import { fechaLarga, nombreDelMes, pesos } from "@/lib/reglas";
import type { Quien } from "@/lib/permisos";
import { boton, cx } from "./estilos";
import { estadoDePago } from "./estadoDePago";
import type { Persona } from "./Gente";
import { Tarjeta } from "./Tarjeta";

type Fila = { clave: string; punto: string; titulo: string; detalle: string; accion?: { nombre: string; href: string; principal?: boolean } };

const de = (n: number, uno: string, varios: string) => (n === 1 ? uno : varios);

/**
 * Lo que el mandante arriesga hoy, en el orden de lo que le cuesta: pagar un estado de pago que no
 * debía, no retener a tiempo, que su equipo revise papeles que ya están bien y no tener la
 * carpeta lista para una fiscalización.
 */
export async function EnRiesgo({
  quien,
  contratos,
  gente,
  className,
}: {
  quien: Extract<Quien, { tipo: "usuario" }>;
  contratos: { id: string; obra: { id: string }; contratista: { razonSocial: string } }[];
  gente: Persona[];
  className?: string;
}) {
  const ver = alcance(quien);
  const periodo = periodoPedido(undefined);
  const mes = nombreDelMes(periodo);
  const obras = [...new Set(contratos.map(({ obra }) => obra.id))];
  const [cierres, retenciones, fiscalizacion] = await Promise.all([
    Promise.all(contratos.map((contrato) => cierreDelMes(ver, periodo, contrato.id))),
    db.propuesta.findMany({
      where: { AND: [ver.propuestas, { tipo: "retencion", OR: [{ estado: "pendiente" }, { estado: "aprobada", liberadaEn: null }] }] },
      select: { estado: true, monto: true },
    }),
    // Arma la carpeta entera de cada obra: se llama una vez por obra.
    Promise.all(obras.map((obraId) => resumenDeFiscalizacion(quien, obraId, periodo))),
  ]);
  const carpetas = fiscalizacion.filter((resumen) => resumen != null);
  const completos = carpetas.reduce((total, { completos }) => total + completos, 0);
  const registrados = carpetas.reduce((total, { trabajadores }) => total + trabajadores, 0);
  const sinPapeles = [...new Set(carpetas.flatMap(({ contratistasSinPapelesDelMes }) => contratistasSinPapelesDelMes))];
  const lista = carpetas.length > 0 && carpetas.every(({ lista }) => lista);

  const pagos = cierres.flatMap((cierre) => {
    if (!cierre) return [];
    const estado = estadoDePago({
      mes,
      contratista: cierre.marco.contratista.razonSocial,
      faltan: cierre.faltan,
      personas: cierre.personas.length,
      sinCotizar: cierre.personas.filter((p) => p.diasCotizados != null && p.diasCotizados < p.diasTrabajados).length,
      enRevision: cierre.enRevision,
      vencido: cierre.vencido,
      limite: fechaLarga(cierre.limite),
      retenciones: cierre.retenciones,
    });
    return [{ estado, contratista: cierre.marco.contratista.razonSocial, href: `/cierre?${new URLSearchParams({ contrato: cierre.marco.id, periodo })}` }];
  });
  const noSeCursan = pagos.filter(({ estado }) => estado.tono === "mal");
  const primero = noSeCursan[0];

  const porDecidir = retenciones.filter(({ estado }) => estado === "pendiente");
  const retenido = retenciones.filter(({ estado }) => estado === "aprobada").reduce((total, { monto }) => total + (monto ?? 0), 0);
  const decide = puede(quien, "decidir_sancion");

  const cuenta = (...consecuencias: Persona["consecuencia"][]) => gente.filter((p) => consecuencias.includes(p.consecuencia)).length;
  const observados = cuenta("no_entra", "falta");
  const sinRevisar = cuenta("en_revision", "sin_documentos");

  const filas: Fila[] = [
    primero
      ? {
          clave: "pago",
          punto: "bg-mal",
          titulo:
            noSeCursan.length === 1
              ? `El estado de pago de ${mes} de ${primero.contratista} no se puede cursar`
              : `${noSeCursan.length} estados de pago de ${mes} no se pueden cursar`,
          detalle: `${
            noSeCursan.length > 1
              ? `${primero.contratista}: ${primero.estado.porque.join(" ").replace(/^F/, "f")}`
              : primero.estado.porque.join(" ")
          }${
            noSeCursan.length > 1 ? ` También ${noSeCursan.slice(1).map(({ contratista }) => contratista).join(", ")}.` : ""
          }`,
          accion: { nombre: "Ver el cierre", href: primero.href, principal: true },
        }
      : {
          clave: "pago",
          punto: pagos.some(({ estado }) => estado.tono === "espera") ? "bg-borde-fuerte" : "bg-bien",
          titulo: pagos.some(({ estado }) => estado.tono === "espera")
            ? `Estoy revisando los papeles de ${mes}`
            : `Los estados de pago de ${mes} se pueden cursar`,
          detalle: "Cada contratista entregó el certificado F30-1 y la planilla de cotizaciones, y los días calzan.",
          accion: { nombre: "Ver el cierre", href: "/cierre" },
        },
    porDecidir.length > 0
      ? {
          clave: "retencion",
          punto: "bg-ojo",
          titulo: `${porDecidir.length} ${de(porDecidir.length, "retención espera", "retenciones esperan")} una decisión, por ${pesos(
            porDecidir.reduce((total, { monto }) => total + (monto ?? 0), 0),
          )}`,
          detalle: `${retenido > 0 ? `Ya se retienen ${pesos(retenido)}. ` : ""}${
            decide ? "Mientras no la apruebes, no se retiene nada." : "La decide el administrador de obra."
          }`,
          accion: { nombre: decide ? "Decidir" : "Ver el fundamento", href: "/propuestas", principal: decide },
        }
      : {
          clave: "retencion",
          punto: "bg-bien",
          titulo: retenido > 0 ? `Se retienen ${pesos(retenido)} a contratistas que no están al día` : "No hay nada que retener hoy",
          detalle: "Cuando un contratista no está al día, propongo cuánto retener del estado de pago antes de que se pague.",
        },
    {
      clave: "revision",
      punto: observados > 0 ? "bg-mal" : "bg-bien",
      titulo:
        observados > 0
          ? `Solo ${observados} de ${gente.length} ${de(gente.length, "trabajador necesita", "trabajadores necesitan")} revisión`
          : "Ningún trabajador necesita revisión",
      detalle: `Ya revisé los papeles de ${gente.length - sinRevisar}${sinRevisar > 0 ? `; ${sinRevisar} todavía no los tienen completos o los estoy leyendo` : ""}. Tu equipo mira solo lo observado.`,
      accion: observados > 0 ? { nombre: "Ver los observados", href: `/trabajadores?ver=${cuenta("no_entra") > 0 ? "no_entra" : "falta"}` } : undefined,
    },
    {
      clave: "fiscalizacion",
      punto: lista ? "bg-bien" : "bg-ojo",
      titulo: lista
        ? "Lista para una fiscalización"
        : `${completos} de ${registrados} ${de(registrados, "trabajador tiene", "trabajadores tienen")} el registro completo para una fiscalización`,
      detalle: lista
        ? "Cada trabajador con su contrato, sus documentos, sus días contra lo pagado, sus avisos y sus casos, lista para imprimir."
        : sinPapeles.length > 0
          ? `Falta el certificado F30-1 o las cotizaciones de ${mes} de ${sinPapeles.join(" y ")}.`
          : "A los demás les falta algún papel del legajo o del mes.",
      accion: { nombre: lista ? "Prepararla" : "Ver qué falta", href: "/fiscalizacion" },
    },
  ];

  // Solo está a la vista lo que pide algo; lo que está bien se cuenta y se abre si se quiere ver.
  const bien = filas.filter(({ punto }) => punto === "bg-bien");
  const enRiesgo = filas.filter(({ punto }) => punto !== "bg-bien");
  const fila = (una: Fila) => (
    <li key={una.clave} className="flex flex-wrap items-start gap-x-3 gap-y-2 border-b border-borde py-3 last:border-b-0">
      <span aria-hidden className={cx("mt-[0.5em] size-2 shrink-0 rounded-full", una.punto)} />
      <div className="min-w-0 flex-1 basis-56">
        <p className="font-medium text-pretty">{una.titulo}</p>
        <p className="mt-0.5 text-13 text-texto-suave text-pretty">{una.detalle}</p>
      </div>
      {una.accion && (
        <Link href={una.accion.href} className={cx(boton(una.accion.principal ? "principal" : "secundario", "chico"), "ml-5")}>
          {una.accion.nombre}
        </Link>
      )}
    </li>
  );

  return (
    <Tarjeta id="en-riesgo" titulo="Lo que está en riesgo" className={className}>
      {enRiesgo.length === 0 ? <p className="pb-2 text-texto-suave">Nada está en riesgo hoy.</p> : <ul>{enRiesgo.map(fila)}</ul>}
      {bien.length > 0 && (
        <details className="group/bien border-t border-borde">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-15 text-texto-suave hover:text-texto [&::-webkit-details-marker]:hidden">
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-bien" />
            <span className="ml-1">{bien.length === 1 ? "1 punto está bien" : `${bien.length} puntos están bien`}</span>
            <ChevronDown aria-hidden size={16} strokeWidth={1.75} className="transition-transform duration-150 group-open/bien:rotate-180" />
          </summary>
          <ul className="border-t border-borde">{bien.map(fila)}</ul>
        </details>
      )}
    </Tarjeta>
  );
}
