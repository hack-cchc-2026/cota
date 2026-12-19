import Link from "next/link";
import { boton, campo, cx, enlace, rotulo } from "@/app/_ui/estilos";
import { cuantos, momentoCorto } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Encabezado, Vacio } from "@/app/_ui/Pagina";
import { criteriosDeLaObra, type Criterio } from "@/lib/correcciones";
import { alcance, puede } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import { retirarCriterio } from "./acciones";

const VEREDICTO = { apto: "apto", observado: "observado", no_apto: "no apto" } as const;

function Fila({ criterio, puedeRetirar }: { criterio: Criterio; puedeRetirar: boolean }) {
  return (
    <li className="border-b border-borde py-4">
      <p className="text-13 text-texto-tenue">
        {momentoCorto(criterio.creadaEn)}, {criterio.quien}, sobre {criterio.contratista}
      </p>
      <p className="mt-0.5 max-w-[72ch]">«{criterio.motivo}»</p>
      <p className="mt-1 text-15 text-texto-suave">
        {criterio.estadoNuevo && criterio.asignacionId ? (
          <>
            Cambió el veredicto de{" "}
            <Link href={`/legajo/${criterio.asignacionId}`} className={enlace}>
              {criterio.trabajador}
            </Link>
            {criterio.estadoAnterior ? ` de ${VEREDICTO[criterio.estadoAnterior]}` : ""} a {VEREDICTO[criterio.estadoNuevo]}.
          </>
        ) : criterio.regla === "regla_de_la_empresa" ? (
          <>Regla que la empresa le dio al agente.</>
        ) : criterio.regla === "carpeta" ? (
          <>Corrigió de quién era un archivo de una carpeta.</>
        ) : (
          <>Rechazó lo que proponía el agente{criterio.caso ? ` en «${criterio.caso.titulo}»` : ""}.</>
        )}
        {criterio.retiradaEn ? ` Retirado ${momentoCorto(criterio.retiradaEn)}.` : ""}
      </p>
      {puedeRetirar && !criterio.retiradaEn && (
        <details className="mt-2">
          <summary className={cx(enlace, "cursor-pointer")}>Dejar de aplicarlo</summary>
          <form action={retirarCriterio.bind(null, criterio.id)} className="mt-2 max-w-md">
            <label className={rotulo}>
              Por qué se retira (opcional)
              <input name="motivo" maxLength={500} className={campo} />
            </label>
            <button className={cx(boton("secundario", "chico"), "mt-2")}>Retirar el criterio</button>
          </form>
        </details>
      )}
    </li>
  );
}

export default async function Criterios() {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra");
  const { vigentes, retirados } = await criteriosDeLaObra(alcance(sesion.quien));
  const puedeRetirar = puede(sesion.quien, "retirar_criterio");

  return (
    <Marco sesion={sesion}>
      <Encabezado
        volver={{ href: "/agente", nombre: "Agente" }}
        titulo="Criterios de la obra"
        estado={
          vigentes.length === 0
            ? "Todavía nadie le corrige un veredicto al agente."
            : `${cuantos(vigentes.length, "criterio vigente", "criterios vigentes")}. Cada vez que una persona cambia un veredicto y escribe por qué, el agente lo toma en cuenta en sus siguientes revisiones de ese contratista.`
        }
      />
      {vigentes.length === 0 ? (
        <div className="mt-7">
          <Vacio>
            Cuando alguien de la constructora corrija un veredicto en un legajo, su motivo queda aquí como criterio de
            la obra.
          </Vacio>
        </div>
      ) : (
        <ul className="mt-7 max-w-3xl border-t border-borde">
          {vigentes.map((criterio) => (
            <Fila key={criterio.id} criterio={criterio} puedeRetirar={puedeRetirar} />
          ))}
        </ul>
      )}
      {retirados.length > 0 && (
        <details className="mt-8 max-w-3xl">
          <summary className="cursor-pointer text-19 font-medium">Retirados ({retirados.length})</summary>
          <ul className="mt-3 border-t border-borde">
            {retirados.map((criterio) => (
              <Fila key={criterio.id} criterio={criterio} puedeRetirar={false} />
            ))}
          </ul>
        </details>
      )}
    </Marco>
  );
}
