import { boton } from "@/app/_ui/estilos";
import { cuantos, momentoCorto } from "@/app/_ui/formato";
import { Aviso } from "@/app/_ui/Pagina";
import type { EstadoDeLaCola } from "@/lib/eventos";
import { reintentarEvento } from "./acciones";

/** Lo que el agente tiene pendiente ahora, y lo que no pudo terminar. Si no hay nada, no aparece. */
export function Cola({ cola }: { cola: EstadoDeLaCola }) {
  const { enCola, trabajando, detenida, sinTerminar } = cola;
  if (enCola === 0 && trabajando === 0 && sinTerminar.length === 0) return null;
  const ahora = [
    trabajando > 0 ? `está trabajando en ${cuantos(trabajando, "cosa", "cosas")}` : null,
    enCola > 0 ? `tiene ${cuantos(enCola, "cosa", "cosas")} en espera` : null,
  ].filter(Boolean);

  return (
    <section className="mt-7">
      {detenida ? (
        <Aviso tono="mal">
          El agente tiene {cuantos(enCola, "cosa", "cosas")} en espera y no las está tomando. Avisa a quien administra la
          plataforma: lo que se suba mientras tanto queda guardado y se revisa cuando vuelva.
        </Aviso>
      ) : (
        ahora.length > 0 && <Aviso tono="neutro">Ahora el agente {ahora.join(" y ")}.</Aviso>
      )}
      {sinTerminar.length > 0 && (
        <>
          <h2 className="mt-5 text-16 font-semibold">No pudo terminar</h2>
          <ul className="mt-2 border-y border-borde">
            {sinTerminar.map((evento) => (
              <li key={evento.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-borde py-2.5 last:border-b-0">
                <span>
                  {evento.trabajo}
                  <span className="block text-13 text-texto-suave">
                    {evento.porCuentaDe}, {momentoCorto(evento.creadoEn)}.{" "}
                    {evento.llegoAlTope ? "Llegó al tope de vueltas sin cerrar." : "Falló después de varios intentos."}
                  </span>
                </span>
                <form action={reintentarEvento.bind(null, evento.id)}>
                  <button className={boton("secundario", "chico")}>Intentar de nuevo</button>
                </form>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
