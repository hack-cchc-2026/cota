import { cierreDelMes } from "@/lib/mes";
import type { Alcance } from "@/lib/permisos";
import { fechaLarga, nombreDelMes } from "@/lib/reglas";
import { estadoDePago } from "./estadoDePago";

/** El estado de pago del mes de cada contrato marco: si se puede cursar y dónde se ve su cierre. */
export async function pagosDelMes(ver: Alcance, contratos: { id: string }[], periodo: string) {
  const cierres = await Promise.all(contratos.map(({ id }) => cierreDelMes(ver, periodo, id)));
  return cierres.flatMap((cierre) => {
    if (!cierre) return [];
    const contratista = cierre.marco.contratista.razonSocial;
    const estado = estadoDePago({
      mes: nombreDelMes(periodo),
      contratista,
      faltan: cierre.faltan,
      personas: cierre.personas.length,
      sinCotizar: cierre.personas.filter((p) => p.diasCotizados != null && p.diasCotizados < p.diasTrabajados).length,
      enRevision: cierre.enRevision,
      vencido: cierre.vencido,
      limite: fechaLarga(cierre.limite),
      retenciones: cierre.retenciones,
    });
    const { vencido, faltan, papeles, personas, limite } = cierre;
    return [{ id: cierre.marco.id, obra: cierre.marco.obra.nombre, estado, contratista, vencido, faltan, papeles, personas, limite, href: `/cierre?${new URLSearchParams({ contrato: cierre.marco.id, periodo })}` }];
  });
}
