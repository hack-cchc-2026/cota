import { boton, campo, rotulo } from "@/app/_ui/estilos";
import type { CierreDelMes } from "@/lib/mes";
import { fechaEnChile, mesAnterior } from "@/lib/reglas";

/** Elegir el mes y, si hay más de uno, el contrato marco. */
export function Periodo({ cierre, deQuien }: { cierre: CierreDelMes; deQuien: "obra" | "contratista" }) {
  return (
    <form method="get" className="mt-7 flex flex-wrap items-end gap-3">
      {cierre.contratos.length > 1 && (
        <label className={rotulo}>
          {deQuien === "contratista" ? "Contratista" : "Contrato marco"}
          <select name="contrato" defaultValue={cierre.marco.id} className={campo}>
            {cierre.contratos.map((c) => (
              <option key={c.id} value={c.id}>
                {deQuien === "contratista" ? c.contratista.razonSocial : c.obra.nombre}
                {c.faena ? `, ${c.faena}` : ""}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className={rotulo}>
        Mes
        <input type="month" name="periodo" defaultValue={cierre.periodo} max={mesAnterior(fechaEnChile())} className={campo} />
      </label>
      <button className={boton("secundario")}>Ver ese mes</button>
    </form>
  );
}
