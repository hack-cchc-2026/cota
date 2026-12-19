import { pedirDesvinculacion } from "@/app/casos/acciones";
import { Dialogo } from "@/app/_ui/Dialogo";
import { areaDeTexto, boton, campo, rotulo } from "@/app/_ui/estilos";
import { Aviso } from "@/app/_ui/Pagina";
import { causalesDeDesvinculacion } from "@/lib/casos/desvincular";
import { fechaEnChile } from "@/lib/reglas/fechas";

/**
 * «Quiero desvincular»: el contratista le pide al agente que revise antes de firmar nada.
 * Aquí no se desvincula a nadie: el pedido vuelve como un caso con los riesgos y la carta.
 */
export function Desvincular({ asignacionId, trabajador, falla }: { asignacionId: string; trabajador: string; falla: string | null }) {
  const nombre = trabajador.split(" ")[0];
  return (
    <Dialogo
      abrir="Quiero desvincular"
      variante="fantasma"
      forma="lateral"
      titulo={`Desvincular a ${trabajador}`}
      descripcion="Antes de que firmes nada, reviso si hay riesgos."
    >
      <form action={pedirDesvinculacion.bind(null, asignacionId)} className="space-y-5">
        {falla && <Aviso tono="mal">{falla}</Aviso>}
        <div className="rounded-fila bg-primario-suave px-4 py-3 text-15">
          <p className="font-medium">Esto no desvincula a nadie.</p>
          <p className="mt-1 text-pretty">
            Reviso el contrato de {nombre}, su asistencia y sus cotizaciones, y te devuelvo un caso con los riesgos que veo, lo
            que falta y la carta redactada. La decisión es tuya.
          </p>
        </div>
        <label className={rotulo}>
          Causal
          <select name="causal" required defaultValue="" className={campo}>
            <option value="" disabled>
              Elige la causal
            </option>
            {causalesDeDesvinculacion().map(({ clave, nombre: causal }) => (
              <option key={clave} value={clave}>
                {causal}
              </option>
            ))}
          </select>
        </label>
        <label className={rotulo}>
          Fecha en que terminaría el contrato
          <input type="date" name="fechaTermino" required min={fechaEnChile()} className={campo} />
        </label>
        <label className={rotulo}>
          Qué pasó
          <textarea
            name="hechos"
            required
            minLength={10}
            maxLength={1000}
            rows={5}
            placeholder="Los hechos, con sus fechas. Es lo que uso para revisar y para redactar la carta."
            className={areaDeTexto}
          />
        </label>
        <button className={boton("principal")}>Pedir la revisión</button>
        <p className="text-13 text-texto-suave text-pretty">
          Las reglas legales que uso en esta revisión están por confirmar con el abogado del equipo: lo que te devuelvo son
          riesgos para revisar, no una respuesta legal.
        </p>
      </form>
    </Dialogo>
  );
}
