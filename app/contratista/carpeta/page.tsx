import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cx, enlace } from "@/app/_ui/estilos";
import { cuantos, momentoCorto } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { Estado } from "@/app/_ui/Veredicto";
import { carpetasDe } from "@/lib/carpetas";
import { FALLAS_DE_CARPETA } from "@/lib/carpetas/ordenar";
import { db } from "@/lib/db";
import { FALLAS, FORMATOS_ACEPTADOS, MAXIMO_POR_CARPETA } from "@/lib/documentos";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import { Ejemplo } from "./Ejemplo";
import { TARJETA } from "./estilo";
import { Soltar } from "./Soltar";
import { Entendido, Leyendo } from "./Vista";

const TODAS = { ...FALLAS, ...FALLAS_DE_CARPETA };
const FALLO = ["bg-mal", "El agente no pudo ordenarla"] as const;
const ESTADO = {
  recibida: ["border-[1.5px] border-texto-tenue border-r-transparent", "El agente la está ordenando"],
  ordenada: ["bg-ojo", "Ordenada, falta que la revises"],
  confirmada: ["bg-bien", "Revisada"],
} as const;

export default async function CargarCarpeta({ searchParams }: PageProps<"/contratista/carpeta">) {
  const sesion = await exigirUsuario("contratista");
  const { carpeta: carpetaId, falla, ejemplo } = await searchParams;
  const mensaje = typeof falla === "string" && falla in TODAS ? TODAS[falla as keyof typeof TODAS] : null;
  const volver = { href: "/contratista/carpeta", nombre: "Cargar una carpeta" };

  if (ejemplo !== undefined) {
    return (
      <Marco sesion={sesion} lienzo>
        <Encabezado volver={volver} titulo="Carpeta de ejemplo" estado="Lo que hace el agente con una carpeta, sobre archivos inventados." />
        <Aviso className="mt-6">
          Ejemplo: estas personas y estos archivos son inventados, y lo que cambies aquí no se guarda. Sirve para ver cómo
          trabaja el agente antes de cargar una carpeta tuya.
        </Aviso>
        <Ejemplo />
      </Marco>
    );
  }

  if (typeof carpetaId === "string") {
    const [carpeta] = await carpetasDe(sesion.quien, { id: carpetaId });
    if (!carpeta) notFound();
    return (
      <Marco sesion={sesion} lienzo>
        <Encabezado
          volver={volver}
          titulo={`Carpeta del ${momentoCorto(carpeta.creadaEn)}`}
          estado={`${cuantos(carpeta.documentos.length, "archivo", "archivos")}. ${(carpeta.fallo ? FALLO : ESTADO[carpeta.estado])[1]}.`}
        />
        {mensaje && (
          <Aviso tono="mal" className="mt-6">
            {mensaje}
          </Aviso>
        )}
        {carpeta.estado === "recibida" ? <Leyendo carpeta={carpeta} /> : <Entendido carpeta={carpeta} quien={sesion.quien} />}
      </Marco>
    );
  }

  const [contratos, carpetas] = await Promise.all([
    db.contratoMarco.findMany({ where: alcance(sesion.quien).contratosMarco, orderBy: { creadoEn: "asc" }, include: { obra: true } }),
    carpetasDe(sesion.quien),
  ]);
  return (
    <Marco sesion={sesion} lienzo>
      <Encabezado
        volver={{ href: "/trabajadores", nombre: "Mi gente" }}
        titulo="Cargar una carpeta"
        estado="Suelta todos los archivos de tus trabajadores de una vez. El agente los lee, dice de quién es cada uno y qué le falta a cada persona."
      />
      {mensaje && (
        <Aviso tono="mal" className="mt-6">
          {mensaje}
        </Aviso>
      )}
      {contratos.length === 0 ? (
        <div className="mt-7">
          <Vacio>Para cargar una carpeta necesitas un contrato marco con una constructora. Todavía no tienes ninguno.</Vacio>
        </div>
      ) : (
        <Soltar
          envio={randomUUID()}
          formatos={`${FORMATOS_ACEPTADOS},.zip`}
          maximo={MAXIMO_POR_CARPETA}
          contratos={contratos.map(({ id, obra, faena }) => ({ id, nombre: faena ? `${obra.nombre}, ${faena.toLowerCase()}` : obra.nombre }))}
        />
      )}
      <p className="mt-3 text-13 text-texto-suave">
        Hasta {MAXIMO_POR_CARPETA} archivos por carpeta, en PDF, foto o texto.{" "}
        <Link href="/contratista/carpeta?ejemplo" className={enlace}>
          Ver un ejemplo de lo que devuelve el agente
        </Link>
        . ¿Prefieres ir de a uno?{" "}
        <Link href="/contratista/cargar" className={enlace}>
          Cargar un trabajador con el formulario
        </Link>
        .
      </p>

      {carpetas.length > 0 && (
        <section aria-labelledby="anteriores" className={cx(TARJETA, "mt-8 px-5 pt-4 pb-1")}>
          <h2 id="anteriores" className="text-16 font-medium">
            Carpetas que ya subiste
          </h2>
          <ul className="mt-2 border-t border-borde">
            {carpetas.map((carpeta) => (
              <li key={carpeta.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-borde py-3 last:border-b-0">
                <span className="min-w-0 flex-1 basis-56">
                  <Link href={`/contratista/carpeta?carpeta=${carpeta.id}`} className="font-medium hover:underline">
                    Carpeta del {momentoCorto(carpeta.creadaEn)}
                  </Link>
                  <span className="block text-13 text-texto-suave tabular-nums">
                    {cuantos(carpeta.documentos.length, "archivo", "archivos")}
                  </span>
                </span>
                <Estado punto={(carpeta.fallo ? FALLO : ESTADO[carpeta.estado])[0]} className="text-15">
                  {(carpeta.fallo ? FALLO : ESTADO[carpeta.estado])[1]}
                </Estado>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Marco>
  );
}
