import { BotonDeEnvio } from "@/app/_ui/BotonDeEnvio";
import Link from "next/link";
import { boton, enlace } from "@/app/_ui/estilos";
import { momentoCorto } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso } from "@/app/_ui/Pagina";
import { carpetaDelTrabajador, CONSENTIMIENTOS, mensajeDeFalla, TIPOS_DE_CONSENTIMIENTO } from "@/lib/carpeta";
import { alcance } from "@/lib/permisos";
import { exigirTrabajador } from "@/lib/sesion";
import { aceptar, firmarEnPapel } from "../acciones";

export default async function Bienvenida({ searchParams }: PageProps<"/trabajador/bienvenida">) {
  const sesion = await exigirTrabajador();
  const carpeta = await carpetaDelTrabajador(alcance(sesion.quien));
  if (!carpeta) return null;
  const mensaje = mensajeDeFalla((await searchParams).falla);
  const enPapel = carpeta.solicitud?.modalidadFirma === "papel";

  return (
    <Marco sesion={sesion}>
      <Link href="/trabajador" className={`${enlace} inline-block py-2.5`}>
        Volver a mi carpeta
      </Link>
      <h1 className="mt-4 text-28 font-medium">Antes de empezar</h1>
      <p className="mt-1.5 text-16 text-texto-suave">
        Son dos cosas distintas y se aceptan por separado. Léelas con calma.
      </p>
      {mensaje && (
        <Aviso tono="mal" className="mt-5">
          {mensaje}
        </Aviso>
      )}

      {TIPOS_DE_CONSENTIMIENTO.toReversed().map((tipo) => {
        const { titulo, parrafos, aceptar: rotuloDeAceptar } = CONSENTIMIENTOS[tipo];
        const cuando = carpeta.aceptado[tipo];
        return (
          <section key={tipo} className="mt-8 border-t border-borde pt-5">
            <h2 className="text-19 font-medium">{titulo}</h2>
            {parrafos.map((parrafo) => (
              <p key={parrafo} className="mt-2 text-16">
                {parrafo}
              </p>
            ))}
            {cuando ? (
              <p className="mt-3 text-15 text-texto-suave">Aceptado {momentoCorto(cuando)}.</p>
            ) : (
              <div className="mt-4 flex flex-wrap gap-3">
                <form action={aceptar.bind(null, tipo, "bienvenida")}>
                  <BotonDeEnvio className={boton("principal")}>{rotuloDeAceptar}</BotonDeEnvio>
                </form>
                {tipo === "firma_electronica" && !enPapel && (
                  <form action={firmarEnPapel}>
                    <button className={boton("secundario")}>Prefiero firmar en papel</button>
                  </form>
                )}
              </div>
            )}
            {tipo === "firma_electronica" && !cuando && enPapel && (
              <p className="mt-3 text-15 text-texto-suave">
                Elegiste firmar en papel. Tu empleador te entrega los documentos impresos. Puedes cambiar de idea cuando
                quieras.
              </p>
            )}
          </section>
        );
      })}
      <p className="mt-8 text-13 text-texto-tenue">
        Textos provisorios de la demostración: los definitivos los revisa un abogado antes de usarse con trabajadores.
      </p>
    </Marco>
  );
}
