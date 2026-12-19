import { ChevronRight } from "lucide-react";
import { boton } from "@/app/_ui/estilos";
import { momentoCorto } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { enumerar } from "@/app/_ui/Pagina";
import Link from "next/link";
import { carpetaDelTrabajador, type CarpetaDelTrabajador } from "@/lib/carpeta";
import { db } from "@/lib/db";
import { alcance } from "@/lib/permisos";
import { exigirTrabajador } from "@/lib/sesion";
import { avisoVisto } from "./acciones";

const cuantos = (n: number, uno: string, varios: string) => (n === 1 ? `1 ${uno}` : `${n} ${varios}`);

const PASOS: { href: string; nombre: string; pendiente: CarpetaDelTrabajador["pendientes"][number]; detalle: (c: CarpetaDelTrabajador) => string }[] = [
  {
    href: "/trabajador/bienvenida",
    nombre: "Antes de empezar",
    pendiente: "privacidad",
    detalle: (c) => (c.aceptado.privacidad ? "Ya leíste cómo se usan tus datos." : "Lee cómo se usan tus datos y cómo se firma."),
  },
  {
    href: "/trabajador/datos",
    nombre: "Mis datos",
    pendiente: "datos",
    detalle: (c) => (c.faltanDatos ? "Faltan tu RUT o cómo avisarte." : "Tu RUT y cómo avisarte."),
  },
  {
    href: "/trabajador/contratacion",
    nombre: "Datos para tu contrato",
    pendiente: "contratacion",
    detalle: (c) =>
      c.solicitud?.estado === "rechazada"
        ? `Tu empleador no siguió con tu solicitud${c.solicitud.motivoRechazo ? `: ${c.solicitud.motivoRechazo}` : "."}`
        : !c.contratado
          ? "Se piden cuando tu empleador acepta tu solicitud."
          : c.contratacion
            ? "Tu previsión, tu salud y dónde te pagan."
            : "Faltan tu previsión, tu salud y dónde te pagan.",
  },
  {
    href: "/trabajador/firmar",
    nombre: "Firmar",
    pendiente: "firmar",
    detalle: (c) => (c.porFirmar.length > 0 ? `Tienes ${cuantos(c.porFirmar.length, "documento", "documentos")} por firmar.` : "No tienes documentos por firmar."),
  },
  {
    href: "/trabajador/dias",
    nombre: "Mis días",
    pendiente: "dias",
    detalle: (c) =>
      c.diasPorResponder.length > 0
        ? `${cuantos(c.diasPorResponder.length, "día espera", "días esperan")} que digas si está bien.`
        : "Los días que te registraron en la obra.",
  },
];

export default async function InicioDeTrabajador() {
  const sesion = await exigirTrabajador();
  const ver = alcance(sesion.quien);
  const [carpeta, obras, empleador, documentos] = await Promise.all([
    carpetaDelTrabajador(ver),
    db.obra.findMany({ where: ver.obras }),
    db.empresa.findFirst({ where: { AND: [ver.empresas, { tipo: "contratista" }] } }),
    db.documento.findMany({ where: ver.documentos, orderBy: { creadoEn: "asc" } }),
  ]);

  return (
    <Marco sesion={sesion}>
      <h1 className="text-28 font-medium">Hola, {sesion.nombre.split(" ")[0]}</h1>
      <p className="mt-1.5 text-16 text-texto-suave">
        {!empleador
          ? "Todavía no tienes un empleador asignado"
          : carpeta && !carpeta.contratado
            ? `${empleador.razonSocial} te invitó a trabajar`
            : `Trabajas para ${empleador.razonSocial}`}
        {obras.length > 0 && ` en ${enumerar(obras.map((obra) => obra.nombre))}`}.
      </p>
      {carpeta?.contratado &&
        carpeta.ingresos.map(({ obra, estado }) => (
          <p key={obra} className="mt-1 text-15 text-texto-suave">
            {estado === "aprobado"
              ? `Tu ingreso a ${obra} está aprobado.`
              : estado === "rechazado"
                ? `Por ahora no puedes entrar a ${obra}. Tu empleador sabe qué hay que corregir.`
                : `Tu ingreso a ${obra} todavía no está aprobado: se están revisando tus documentos.`}
          </p>
        ))}

      {carpeta && carpeta.avisos.length > 0 && (
        <section className="mt-6 rounded-bloque bg-hundido px-4 py-3.5">
          <h2 className="text-15 font-medium">Lo último que te avisaron</h2>
          <ul className="mt-1.5">
            {carpeta.avisos.slice(0, 3).map((aviso) => (
              <li key={aviso.id} className="border-b border-borde py-2 last:border-b-0">
                <p className="text-13 text-texto-tenue">{momentoCorto(aviso.creadoEn)}</p>
                <p className="font-medium">{aviso.asunto}</p>
                <p className="text-15 text-texto-suave">{aviso.texto}</p>
                <form action={avisoVisto.bind(null, aviso.id)} className="mt-1.5">
                  <button className={boton("fantasma", "chico")}>Entendido</button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      {carpeta && (
        <ul className="mt-7 border-t border-borde">
          {PASOS.map(({ href, nombre, pendiente, detalle }) => (
            <li key={href} className="border-b border-borde">
              <Link
                href={href}
                className="-mx-2 flex min-h-14 items-center justify-between gap-4 rounded-fila px-2 py-3 text-16 transition-colors duration-150 hover:bg-realce focus-visible:-outline-offset-2"
              >
                <span>
                  {nombre}
                  <span className="block text-15 text-texto-suave">{detalle(carpeta)}</span>
                </span>
                {carpeta.pendientes.includes(pendiente) ? (
                  <span className="shrink-0 rounded-full bg-ojo/15 px-2.5 py-0.5 text-13 font-medium">Pendiente</span>
                ) : (
                  <ChevronRight size={20} strokeWidth={1.75} aria-hidden className="shrink-0 text-texto-tenue" />
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-9 text-19 font-medium">Mis documentos</h2>
      {documentos.length === 0 ? (
        <p className="mt-2 text-texto-suave">
          Aquí queda una copia de cada documento tuyo: tu contrato y los papeles que firmes. Todavía no hay ninguno.
        </p>
      ) : (
        <>
          <p className="mt-1 text-texto-suave">
            {documentos.length === 1 ? "Una copia de tu documento." : `Una copia de tus ${documentos.length} documentos.`} Toca
            uno para leerlo.
          </p>
          <ul className="mt-3 border-t border-borde">
            {documentos.map((documento) => (
              <li key={documento.id} className="border-b border-borde">
                <a
                  href={`/documentos/${documento.id}`}
                  target="_blank"
                  className="-mx-2 flex min-h-14 items-center justify-between gap-4 rounded-fila px-2 py-3 text-16 transition-colors duration-150 hover:bg-realce focus-visible:-outline-offset-2"
                >
                  {documento.nombre}
                  <ChevronRight size={20} strokeWidth={1.75} aria-hidden className="shrink-0 text-texto-tenue" />
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </Marco>
  );
}
