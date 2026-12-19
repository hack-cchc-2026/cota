import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { salir } from "@/app/entrar/acciones";
import { hoyEnChile } from "@/app/_ui/formato";
import { obrasDePorteria, registroDeHoy } from "@/lib/porteria";
import { hayVozDelServidor } from "@/lib/porteria/voz";
import { exigirUsuario, inicioDe } from "@/lib/sesion";
import { Radio } from "./Radio";

export const metadata: Metadata = { title: "Portería" };
export const viewport: Viewport = { themeColor: "#1a1d20", colorScheme: "dark" };

/**
 * La portería: un walkie-talkie en el teléfono del portero. Pregunta si alguien puede entrar y
 * control le responde con voz. La constructora también puede abrirla para probarla.
 */
export default async function Porteria({ searchParams }: PageProps<"/porteria">) {
  const sesion = await exigirUsuario("portero", "administrador_obra", "administrativo_obra");
  const { obra: pedida, demo, radio: intensidad } = await searchParams;
  const obras = await obrasDePorteria(sesion.quien);
  const obra = obras.find((o) => o.id === pedida) ?? obras[0];
  const esPortero = sesion.quien.rol === "portero";

  const radio = Number(intensidad);
  const salida = esPortero ? (
    <form action={salir}>
      <button className="h-11 rounded-full border border-white/25 px-5 text-[15px] text-white/85">Salir</button>
    </form>
  ) : (
    <Link href={inicioDe(sesion)} className="h-11 rounded-full border border-white/25 px-5 text-[15px] leading-11 text-white/85">
      Volver
    </Link>
  );

  return (
    <main className="min-h-dvh bg-[#1a1d20] text-white">
      <h1 className="sr-only">Portería de {obra?.nombre ?? "la obra"}</h1>
      {obra ? (
        <Radio
          key={obra.id}
          obraId={obra.id}
          obraNombre={obra.nombre}
          canal={obras.indexOf(obra) + 1}
          vozDelServidor={hayVozDelServidor()}
          demo={demo === "1"}
          intensidad={intensidad !== undefined && Number.isFinite(radio) ? radio : undefined}
          registroInicial={await registroDeHoy(sesion.quien, obra.id)}
        >
          <footer className="flex flex-col gap-4 border-t border-white/10 pt-5">
            {obras.length > 1 && (
              <nav aria-label="Cambiar de obra" className="flex flex-wrap gap-2">
                {obras.map((o, i) => (
                  <Link
                    key={o.id}
                    href={`/porteria?obra=${o.id}`}
                    aria-current={o.id === obra.id ? "page" : undefined}
                    className={`h-10 rounded-full px-4 text-[15px] leading-10 ${o.id === obra.id ? "bg-white text-black" : "border border-white/25 text-white/85"}`}
                  >
                    Canal {i + 1}: {o.nombre}
                  </Link>
                ))}
              </nav>
            )}
            <div className="flex items-center justify-between gap-3">
              <p className="text-[15px] text-white/60">{hoyEnChile()}</p>
              {salida}
            </div>
          </footer>
        </Radio>
      ) : (
        <div className="mx-auto flex max-w-md flex-col gap-4 px-5 pt-10">
          <p className="text-[17px] text-white/75">No estás puesto en ninguna obra. Pídele a la constructora que te agregue.</p>
          {salida}
        </div>
      )}
    </main>
  );
}
