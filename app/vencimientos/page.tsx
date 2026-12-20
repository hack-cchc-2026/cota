import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { cx, enlace } from "@/app/_ui/estilos";
import { conMayuscula, cuantos, fechaCorta } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Encabezado, Vacio } from "@/app/_ui/Pagina";
import { Estado } from "@/app/_ui/Veredicto";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import { DIAS_DE_AVISO, vencimientos, type ClaseDeVencimiento, type Vencimiento } from "@/lib/vencimientos";

const CLASE: Record<ClaseDeVencimiento, string> = {
  contrato_marco: "Contrato marco",
  contrato_trabajo: "Contrato de trabajo",
  examen_altura: "Examen de altura",
  permiso_trabajo: "Permiso de trabajo",
};

const cuando = ({ dias }: Vencimiento) =>
  dias < 0 ? `Venció hace ${cuantos(-dias, "día", "días")}` : dias === 0 ? "Vence hoy" : `Vence en ${cuantos(dias, "día", "días")}`;

function Lista({ titulo, filas, punto, plegada = false }: { titulo: string; filas: Vencimiento[]; punto: string; plegada?: boolean }) {
  if (filas.length === 0) return null;
  const encabezado = (
    <h2 className="text-16 font-medium">
      {titulo} ({filas.length})
    </h2>
  );
  const lista = (
      <ul className="mt-2 border-t border-borde">
        {filas.map((fila) => (
          <li key={`${fila.clase}-${fila.clave}`} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-borde py-3">
            <div className="min-w-0">
              <p className="font-medium">
                {fila.asignacionId ? (
                  <Link href={`/legajo/${fila.asignacionId}`} className={enlace}>
                    {fila.quien}
                  </Link>
                ) : (
                  <Link href={`/contrato-marco/${fila.contratoMarcoId}`} className={enlace}>
                    {conMayuscula(fila.quien)}
                  </Link>
                )}
              </p>
              <p className="text-15 text-texto-suave">
                {CLASE[fila.clase]}, {fila.contratista}, {fila.obra}
              </p>
            </div>
            <div className={cx("text-15", "sm:text-right")}>
              <Estado punto={punto}>{cuando(fila)}</Estado>
              <p className="text-13 text-texto-tenue">{fechaCorta(new Date(`${fila.fecha}T00:00:00Z`))}</p>
            </div>
          </li>
        ))}
      </ul>
  );
  return plegada ? (
    <details className="group mt-7 max-w-3xl">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 border-y border-borde group-open:border-b-0 [&::-webkit-details-marker]:hidden">
        {encabezado}
        <ChevronDown aria-hidden size={18} strokeWidth={1.75} className="ml-auto text-texto-tenue transition-transform duration-150 group-open:rotate-180" />
      </summary>
      {lista}
    </details>
  ) : (
    <section className="mt-7 max-w-3xl">
      {encabezado}
      {lista}
    </section>
  );
}

/** Lo que vence: contrato marco, contratos de trabajo y papeles con vigencia. Solo lectura. */
export default async function Vencimientos() {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  const todos = await vencimientos(alcance(sesion.quien));
  const vencidos = todos.filter(({ dias }) => dias < 0);
  const pronto = todos.filter(({ dias }) => dias >= 0 && dias <= DIAS_DE_AVISO);
  const despues = todos.filter(({ dias }) => dias > DIAS_DE_AVISO);

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo="Lo que vence"
        estado={
          todos.length === 0
            ? "Ningún documento leído trae fecha de término."
            : vencidos.length + pronto.length === 0
              ? `Nada vence en los próximos ${DIAS_DE_AVISO} días.`
              : `${cuantos(vencidos.length, "documento ya venció", "documentos ya vencieron")} y ${cuantos(pronto.length, "vence", "vencen")} en los próximos ${DIAS_DE_AVISO} días.`
        }
      />
      {todos.length === 0 ? (
        <div className="mt-7">
          <Vacio>Aquí aparecen el contrato marco, los contratos de trabajo y los papeles con vigencia, ordenados por la fecha en que terminan.</Vacio>
        </div>
      ) : (
        <>
          <Lista titulo="Ya vencieron" filas={vencidos} punto="bg-mal" />
          <Lista titulo={`Vencen en los próximos ${DIAS_DE_AVISO} días`} filas={pronto} punto="bg-ojo" />
          <Lista titulo="Más adelante" filas={despues} punto="bg-borde-fuerte" plegada={vencidos.length + pronto.length > 0} />
          <p className="mt-6 max-w-3xl text-13 text-texto-tenue">
            Las fechas salen de lo que el agente leyó en cada documento. Un contrato sin fecha de término no aparece.
          </p>
        </>
      )}
    </Marco>
  );
}
