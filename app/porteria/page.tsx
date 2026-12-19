import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { salir } from "@/app/entrar/acciones";
import { hoyEnChile } from "@/app/_ui/formato";
import { obrasDePorteria, registroDeHoy } from "@/lib/porteria";
import { hayVozDelServidor } from "@/lib/porteria/voz";
import { exigirUsuario, inicioDe } from "@/lib/sesion";
import { Radio } from "./Radio";

export const metadata: Metadata = { title: "Portería" };
export const viewport: Viewport = { themeColor: "#0a0a0a", colorScheme: "dark" };

/**
 * La portería: un walkie-talkie en el teléfono del portero. Pregunta si alguien puede entrar y
 * control le responde con voz. La constructora también puede abrirla para probarla.
 */
export default async function Porteria({ searchParams }: PageProps<"/porteria">) {
  const sesion = await exigirUsuario("portero", "administrador_obra", "administrativo_obra");
  const { obra: pedida, demo } = await searchParams;
  const obras = await obrasDePorteria(sesion.quien);
  const obra = obras.find((o) => o.id === pedida) ?? obras[0];
  const esPortero = sesion.quien.rol === "portero";

  return (
    <main className="min-h-dvh bg-neutral-950 text-white">
      <header className="mx-auto flex w-full max-w-md items-center justify-between gap-3 px-5 pt-5 pb-4">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold tracking-wide text-white/55 uppercase">Portería · {hoyEnChile()}</p>
          <h1 className="truncate text-[22px] font-semibold">{obra?.nombre ?? "Sin obra"}</h1>
        </div>
        {esPortero ? (
          <form action={salir}>
            <button className="h-10 rounded-full border border-white/20 px-4 text-[14px] text-white/80">Salir</button>
          </form>
        ) : (
          <Link href={inicioDe(sesion)} className="h-10 rounded-full border border-white/20 px-4 text-[14px] leading-10 text-white/80">
            Volver
          </Link>
        )}
      </header>
      {obras.length > 1 && (
        <nav className="mx-auto flex w-full max-w-md gap-2 overflow-x-auto px-5 pb-4">
          {obras.map((o) => (
            <Link
              key={o.id}
              href={`/porteria?obra=${o.id}`}
              className={`h-9 shrink-0 rounded-full px-3 text-[14px] leading-9 ${o.id === obra?.id ? "bg-white text-black" : "border border-white/20 text-white/80"}`}
            >
              {o.nombre}
            </Link>
          ))}
        </nav>
      )}
      {obra ? (
        <Radio
          key={obra.id}
          obraId={obra.id}
          vozDelServidor={hayVozDelServidor()}
          demo={demo === "1"}
          registroInicial={await registroDeHoy(sesion.quien, obra.id)}
        />
      ) : (
        <p className="mx-auto max-w-md px-5 text-[17px] text-white/70">No estás puesto en ninguna obra. Pídele a la constructora que te agregue.</p>
      )}
    </main>
  );
}
