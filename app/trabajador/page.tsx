import { Check, ChevronRight, FileText } from "lucide-react";
import { boton, cx } from "@/app/_ui/estilos";
import { diaCorto, momentoCorto } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { enumerar } from "@/app/_ui/Pagina";
import Link from "next/link";
import { carpetaDelTrabajador, type CarpetaDelTrabajador } from "@/lib/carpeta";
import { casosDe, type CasoVisto } from "@/lib/casos";
import { db } from "@/lib/db";
import { alcance } from "@/lib/permisos";
import { exigirTrabajador } from "@/lib/sesion";
import { avisoVisto } from "./acciones";

const TITULO_DEL_PAPEL: Record<string, string> = {
  derecho_a_saber: "Derecho a saber",
  elementos_de_proteccion_personal: "Entrega de elementos de protección personal",
  reglamento_interno: "Entrega del reglamento interno",
  examen_altura: "Examen de altura",
};
const TITULO_DEL_TIPO: Record<string, string> = { contrato_trabajo: "Contrato de trabajo", anexo: "Anexo de contrato" };

/** Un archivo escaneado se llama «scan_0003.pdf»: al trabajador se le dice qué papel es. */
function tituloDelDocumento({ nombre, papel, tipo }: { nombre: string; papel: string | null; tipo: string }) {
  if (!/\.[a-z0-9]{2,4}$/i.test(nombre)) return nombre;
  return (papel && TITULO_DEL_PAPEL[papel]) || TITULO_DEL_TIPO[tipo] || "Documento";
}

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

type Pendiente = CarpetaDelTrabajador["pendientes"][number];

// Lo que le toca hacer ahora, dicho como una sola cosa y con su botón.
const AHORA: Record<Pendiente, { titulo: (c: CarpetaDelTrabajador) => string; detalle: string; boton: string }> = {
  privacidad: {
    titulo: () => "Antes de empezar, lee cómo se usan tus datos",
    detalle: "Son dos textos cortos. Los aceptas por separado.",
    boton: "Leer y aceptar",
  },
  datos: {
    titulo: () => "Faltan tus datos",
    detalle: "Tu RUT y cómo avisarte. Con eso tu empleador recibe tu solicitud.",
    boton: "Completar mis datos",
  },
  contratacion: {
    titulo: () => "Faltan los datos para tu contrato",
    detalle: "Tu previsión, tu salud y dónde te pagan. Se piden recién ahora, para hacer tu contrato.",
    boton: "Completar los datos",
  },
  firmar: {
    titulo: (c) => `Tienes ${cuantos(c.porFirmar.length, "documento", "documentos")} por firmar`,
    detalle: "Léelo completo antes de firmar. Te queda una copia aquí.",
    boton: "Leer y firmar",
  },
  dias: {
    titulo: (c) => `${cuantos(c.diasPorResponder.length, "día espera", "días esperan")} que digas si está bien`,
    detalle: "Revisa los días que te registraron. Si uno no calza, lo dices ahí mismo.",
    boton: "Revisar mis días",
  },
};

// Solo lo que de verdad se completa una vez lleva visto bueno; firmar y los días van y vienen.
const HECHO: Partial<Record<Pendiente, (c: CarpetaDelTrabajador) => boolean>> = {
  privacidad: (c) => Boolean(c.aceptado.privacidad),
  datos: (c) => !c.faltanDatos,
  contratacion: (c) => Boolean(c.contratacion),
};

// En qué está cada cosa que el agente sigue, dicho para quien no conoce los estados de un caso.
const EN_QUE_ESTA: Record<CasoVisto["estado"], string> = {
  abierto: "Lo sigo yo.",
  esperando_aprobacion: "Falta que alguien lo apruebe.",
  esperando_respuesta: "Espero una respuesta.",
  escalado: "Lo está viendo la constructora.",
  cerrado: "Ya está resuelto.",
};

const TARJETA = "relative overflow-hidden rounded-bloque border border-borde before:absolute before:inset-y-0 before:left-0 before:w-[3px]";

export default async function InicioDeTrabajador() {
  const sesion = await exigirTrabajador();
  const ver = alcance(sesion.quien);
  const [carpeta, obras, empleador, documentos, casos] = await Promise.all([
    carpetaDelTrabajador(ver),
    db.obra.findMany({ where: ver.obras }),
    db.empresa.findFirst({ where: { AND: [ver.empresas, { tipo: "contratista" }] } }),
    db.documento.findMany({ where: ver.documentos, orderBy: { creadoEn: "asc" } }),
    // Al trabajador solo le llegan los casos en que el agente le escribió algo.
    casosDe(sesion.quien),
  ]);

  const siguiente = carpeta ? PASOS.find(({ pendiente }) => carpeta.pendientes.includes(pendiente)) : undefined;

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

      {carpeta && siguiente && (
        <section aria-labelledby="ahora" className={cx(TARJETA, "mt-6 px-5 py-4 before:bg-ojo")}>
          <p className="text-13 font-medium text-texto-suave">
            {carpeta.pendientes.length === 1 ? "Te falta una cosa" : `Te faltan ${carpeta.pendientes.length} cosas`}. Empieza por esta:
          </p>
          <h2 id="ahora" className="mt-1 text-19 font-medium text-pretty">
            {AHORA[siguiente.pendiente].titulo(carpeta)}
          </h2>
          <p className="mt-1 text-15 text-texto-suave">{AHORA[siguiente.pendiente].detalle}</p>
          <Link href={siguiente.href} className={cx(boton("principal", "grande"), "mt-4 w-full")}>
            {AHORA[siguiente.pendiente].boton}
          </Link>
        </section>
      )}
      {carpeta && !siguiente && (
        <section className={cx(TARJETA, "mt-6 px-5 py-4 before:bg-bien")}>
          <h2 className="text-19 font-medium">Estás al día</h2>
          <p className="mt-1 text-15 text-texto-suave">No tienes nada pendiente. Si llega un documento o un día por revisar, aparece aquí.</p>
        </section>
      )}

      {casos.length > 0 && (
        <section aria-labelledby="casos" className={cx(TARJETA, "mt-4 px-5 py-4 before:bg-primario")}>
          <h2 id="casos" className="text-15 font-medium">
            Lo que estoy siguiendo por ti
          </h2>
          <p className="text-13 text-texto-suave">Soy el agente que revisa tus papeles en la obra. Si hay algo que te toque hacer, te aviso aquí.</p>
          <ul className="mt-2">
            {casos.map((caso) => (
              <li key={caso.id} className="border-t border-borde py-3 last:pb-0">
                <p className="text-16 text-pretty">{caso.texto}</p>
                <p className="mt-1 text-13 text-texto-suave">
                  Desde el {diaCorto(caso.abiertoEn)}. {EN_QUE_ESTA[caso.estado]}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {carpeta && carpeta.avisos.length > 0 && (
        <section aria-labelledby="avisos" className="mt-4 rounded-bloque bg-hundido px-5 py-3.5">
          <h2 id="avisos" className="text-15 font-medium">
            Lo último que te avisaron
          </h2>
          <ul className="mt-1.5">
            {carpeta.avisos.slice(0, 3).map((aviso) => (
              <li key={aviso.id} className="border-b border-borde py-2 last:border-b-0">
                <p className="text-13 text-texto-tenue">{momentoCorto(aviso.creadoEn)}</p>
                <p className="font-medium">{aviso.asunto}</p>
                <p className="text-15 text-texto-suave">{aviso.texto}</p>
                <form action={avisoVisto.bind(null, aviso.id)} className="mt-1.5">
                  <button className={boton("secundario", "chico")}>Entendido</button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      {carpeta && (
        <ul className="mt-6 border-t border-borde">
          {PASOS.map(({ href, nombre, pendiente, detalle }) => {
            const falta = carpeta.pendientes.includes(pendiente);
            const hecho = !falta && (HECHO[pendiente]?.(carpeta) ?? false);
            return (
              <li key={href} className="border-b border-borde">
                <Link
                  href={href}
                  className="-mx-2 flex min-h-14 items-center gap-3 rounded-fila px-2 py-3 text-16 transition-colors duration-150 hover:bg-realce focus-visible:-outline-offset-2"
                >
                  <span
                    aria-hidden
                    className={cx(
                      "flex size-6 shrink-0 items-center justify-center rounded-full",
                      falta ? "border-[1.5px] border-ojo" : hecho ? "bg-bien-suave text-bien" : "border-[1.5px] border-borde-fuerte",
                    )}
                  >
                    {hecho && <Check size={14} strokeWidth={2.5} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cx(falta && "font-medium")}>{nombre}</span>
                    <span className="block text-15 text-texto-suave">{detalle(carpeta)}</span>
                  </span>
                  {falta ? (
                    <span className="shrink-0 rounded-full bg-ojo-suave px-2.5 py-0.5 text-13 font-medium">Pendiente</span>
                  ) : (
                    <ChevronRight size={20} strokeWidth={1.75} aria-hidden className="shrink-0 text-texto-tenue" />
                  )}
                </Link>
              </li>
            );
          })}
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
                  className="-mx-2 flex min-h-14 items-center gap-3 rounded-fila px-2 py-3 text-16 transition-colors duration-150 hover:bg-realce focus-visible:-outline-offset-2"
                >
                  <FileText size={20} strokeWidth={1.75} aria-hidden className="shrink-0 text-texto-tenue" />
                  <span className="min-w-0 flex-1">{tituloDelDocumento(documento)}</span>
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
