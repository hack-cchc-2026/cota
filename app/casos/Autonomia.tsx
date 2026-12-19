import { Aviso } from "@/app/_ui/Pagina";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import { boton } from "@/app/_ui/estilos";
import { FALLAS_DE_PERMISO, ofertasPara, permisosVigentes } from "@/lib/autonomia";
import type { SesionDeUsuario } from "@/lib/sesion";
import { aceptarPermiso, noDarPermiso, retirarPermiso } from "./permisos-del-agente";

const LISTO = {
  dado: "Listo. Desde ahora las envío solo y te aviso después de cada una. Puedes quitarme el permiso aquí abajo.",
  declinado: "Entendido. Sigo pidiendo tu aprobación para cada una.",
  quitado: "Permiso quitado. Desde ahora vuelvo a pedir tu aprobación.",
} as const;

/** La pregunta del agente cuando se ganó el permiso, y lo que pasó con la última decisión. */
export async function OfertasDelAgente({ sesion, consulta }: { sesion: SesionDeUsuario; consulta: Record<string, unknown> }) {
  const ofertas = await ofertasPara(sesion.quien);
  const listo = typeof consulta.permiso === "string" && consulta.permiso in LISTO ? LISTO[consulta.permiso as keyof typeof LISTO] : null;
  const falla =
    typeof consulta.permiso_falla === "string" && consulta.permiso_falla in FALLAS_DE_PERMISO
      ? FALLAS_DE_PERMISO[consulta.permiso_falla as keyof typeof FALLAS_DE_PERMISO]
      : null;
  if (ofertas.length === 0 && !listo && !falla) return null;
  return (
    <div className="mt-6 grid gap-3">
      {falla && <Aviso tono="mal">{falla}</Aviso>}
      {listo && <Aviso tono="bien">{listo}</Aviso>}
      {ofertas.map((oferta) => (
        <Aviso key={`${oferta.contratoMarcoId}:${oferta.clase}`}>
          <p className="font-medium">{oferta.pregunta}</p>
          <p className="mt-1 text-texto-suave">
            Es solo para {oferta.obra}, y solo para esto: algo que se puede deshacer. Sanciones, retenciones y desvinculaciones
            siempre las decide una persona. Me lo puedes quitar cuando quieras.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <form action={aceptarPermiso.bind(null, oferta.contratoMarcoId, oferta.clase)}>
              <button type="submit" className={boton("principal", "chico")}>
                Sí, envíalas solo
              </button>
            </form>
            <form action={noDarPermiso.bind(null, oferta.contratoMarcoId, oferta.clase)}>
              <button type="submit" className={boton("secundario", "chico")}>
                No, sigue preguntándome
              </button>
            </form>
          </div>
        </Aviso>
      ))}
    </div>
  );
}

/** La vista corta: qué hace solo el agente en esta obra, desde cuándo y quién se lo dio. */
export async function LoQueHaceSolo({ sesion }: { sesion: SesionDeUsuario }) {
  const permisos = await permisosVigentes(sesion.quien);
  return (
    <div id="solo" className="mt-6 scroll-mt-6">
      <Tarjeta
        id="lo-que-hace-solo"
        titulo="Lo que el agente hace solo en esta obra"
        cuenta={permisos.length}
        detalle={
          permisos.length === 0
            ? "Nada por ahora: todo lo que propongo espera la aprobación de una persona."
            : "Lo hago sin esperar y aviso después. Lo dejo escrito en el caso y en la bitácora."
        }
      >
        {permisos.length > 0 && (
          <ul>
            {permisos.map((permiso) => (
              <li key={permiso.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-borde py-3 last:border-b-0">
                <div className="min-w-0 flex-1 basis-72">
                  <p className="text-15">{permiso.queHace}</p>
                  <p className="mt-0.5 text-13 text-texto-suave">
                    {permiso.obra} · {permiso.contratista} · Permiso del {permiso.desde}, dado por {permiso.dadoPor} después de{" "}
                    {permiso.aprobacionesSeguidas} {permiso.plural} aprobadas sin cambios.
                  </p>
                </div>
                <form action={retirarPermiso.bind(null, permiso.id)}>
                  <button type="submit" className={boton("peligro", "chico")}>
                    Quitar el permiso
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}
