"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Tooltip } from "@base-ui/react/tooltip";
import { Bell, Building2, CalendarCheck, CalendarOff, CalendarRange, DoorOpen, FileText, LoaderCircle, FileCheck2, Flag, FolderOpen, LayoutDashboard, ReceiptText, Scale, ShieldAlert, LogOut, Menu as IconoMenu, MessageSquare, PanelLeftClose, PanelLeftOpen, ScanSearch, UserPlus, Users, X } from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CHAT } from "./chat-y-menu";
import { cx } from "./estilos";
import { Marca } from "./Marca";

const ICONOS = { inicio: LayoutDashboard, casos: FolderOpen, gente: Users, dia: CalendarCheck, ausencia: CalendarOff, mes: ReceiptText, sancion: Scale, agente: ScanSearch, cargar: UserPlus, contrato: FileText, alerta: Bell, semana: CalendarRange, meta: Flag, porteria: DoorOpen, obras: Building2, fiscalizacion: FileCheck2, riesgo: ShieldAlert } as const;

/**
 * `tambien`: otras direcciones que cuentan como estar en este destino. `grupo`: el título bajo el
 * que va; los que no tienen son los de todos los días y van arriba.
 */
export type Destino = { href: string; nombre: string; icono: keyof typeof ICONOS; tambien?: string[]; grupo?: string };

type Props = {
  destinos: Destino[];
  nombre: string;
  rol: string;
  empresa: string;
  plegadoAlEntrar: boolean;
  /** La portería no tiene chat. */
  conChat: boolean;
  salir: () => Promise<void>;
};

const TRAZO = 1.75;

/** El ícono de un destino. Mientras su pantalla se arma, gira: se nota que el clic llegó. */
function IconoDeDestino({ icono }: { icono: Destino["icono"] }) {
  const { pending } = useLinkStatus();
  const Icono = pending ? LoaderCircle : ICONOS[icono];
  return <Icono size={20} strokeWidth={TRAZO} aria-hidden className={cx("shrink-0", pending && "motion-safe:animate-spin")} />;
}

/** El destino activo es el más específico que calza con la dirección. */
function activoEn(destinos: Destino[], ruta: string) {
  const calza = (base: string) => ruta === base || ruta.startsWith(`${base}/`);
  const largo = ({ href, tambien = [] }: Destino) => Math.max(0, ...[href, ...tambien].filter(calza).map((base) => base.length));
  const mejor = destinos.toSorted((a, b) => largo(b) - largo(a))[0];
  return (mejor && largo(mejor) > 0 ? mejor : destinos[0])?.href;
}

export function Menu({ destinos, nombre, rol, empresa, plegadoAlEntrar, conChat, salir }: Props) {
  const ruta = usePathname();
  const activo = activoEn(destinos, ruta);
  const [plegado, setPlegado] = useState(plegadoAlEntrar);
  const [cajon, setCajon] = useState(false);
  const [nuevos, setNuevos] = useState(0);
  useEffect(() => {
    const contar = (evento: Event) => setNuevos((evento as CustomEvent<number>).detail);
    window.addEventListener(CHAT.nuevos, contar);
    return () => window.removeEventListener(CHAT.nuevos, contar);
  }, []);

  function plegar() {
    const nuevo = !plegado;
    setPlegado(nuevo);
    document.cookie = `menu=${nuevo ? "plegado" : "abierto"}; path=/; max-age=31536000; samesite=lax`;
  }

  const lista = (angosto: boolean, alElegir?: () => void) => (
    <nav aria-label="Secciones">
      <ul className="space-y-0.5">
        {destinos.map((destino, indice) => {
          const abreGrupo = indice > 0 && destino.grupo !== destinos[indice - 1]?.grupo;
          const esActivo = destino.href === activo;
          const enlace = (
            <Link
              href={destino.href}
              onClick={alElegir}
              aria-current={esActivo ? "page" : undefined}
              aria-label={angosto ? destino.nombre : undefined}
              className={cx(
                "flex h-9 items-center gap-3 rounded-fila text-15 transition-colors duration-150 focus-visible:-outline-offset-2 max-md:h-11",
                angosto ? "w-10 justify-center" : "px-3",
                esActivo
                  ? "bg-primario-suave font-medium text-primario"
                  : "text-texto-suave hover:bg-hundido hover:text-texto",
              )}
            >
              <IconoDeDestino icono={destino.icono} />
              {!angosto && destino.nombre}
            </Link>
          );
          return (
            <li key={destino.href} className={cx(abreGrupo && (angosto ? "mt-2 border-t border-borde pt-2" : "pt-4"))}>
              {abreGrupo && !angosto && <p className="mb-1 px-3 text-13 text-texto-tenue">{destino.grupo}</p>}
              {angosto ? (
                <Tooltip.Root>
                  <Tooltip.Trigger render={enlace} />
                  <Tooltip.Portal>
                    <Tooltip.Positioner side="right" sideOffset={10}>
                      <Tooltip.Popup className="rounded-chico bg-texto px-2.5 py-1.5 text-13 text-superficie shadow-flota transition-[opacity,scale] duration-150 ease-salida data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0">
                        {destino.nombre}
                      </Tooltip.Popup>
                    </Tooltip.Positioner>
                  </Tooltip.Portal>
                </Tooltip.Root>
              ) : (
                enlace
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );

  const cuenta = (angosto: boolean) => (
    <div className={cx("flex items-center gap-2", angosto && "flex-col")}>
      {!angosto && (
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-15 font-medium">{nombre}</p>
          <p className="truncate text-13 text-texto-suave">{rol}</p>
        </div>
      )}
      <form action={salir}>
        <button
          aria-label="Salir"
          title="Salir"
          className="flex size-10 cursor-pointer items-center justify-center rounded-full text-texto-suave transition-colors duration-150 hover:bg-hundido hover:text-texto"
        >
          <LogOut size={20} strokeWidth={TRAZO} aria-hidden />
        </button>
      </form>
    </div>
  );

  return (
    <Tooltip.Provider delay={200}>
      {/* Escritorio: menú fijo a la izquierda, plegable a íconos. */}
      <aside
        className={cx(
          "sticky top-0 hidden h-dvh shrink-0 flex-col px-3 py-4 transition-[width] duration-200 ease-salida md:flex",
          plegado ? "w-16" : "w-60",
        )}
      >
        <div className={cx("flex h-10 items-center", plegado ? "justify-center" : "justify-between pl-2")}>
          {!plegado && (
            <span className="flex items-center gap-2.5 text-15 font-medium">
              <Marca className="size-6 text-primario" />
              La plataforma
            </span>
          )}
          <button
            onClick={plegar}
            aria-label={plegado ? "Abrir el menú" : "Plegar el menú"}
            aria-expanded={!plegado}
            title={plegado ? "Abrir el menú" : "Plegar el menú"}
            className="flex size-10 cursor-pointer items-center justify-center rounded-full text-texto-suave transition-colors duration-150 hover:bg-hundido hover:text-texto"
          >
            {plegado ? (
              <PanelLeftOpen size={20} strokeWidth={TRAZO} aria-hidden />
            ) : (
              <PanelLeftClose size={20} strokeWidth={TRAZO} aria-hidden />
            )}
          </button>
        </div>

        {/* En una pantalla baja la lista se desliza sola: la cuenta y «Salir» quedan siempre a la vista. */}
        <div className={cx("mt-6 mb-3 min-h-0 flex-1 overflow-y-auto", plegado ? "[scrollbar-width:none]" : "[scrollbar-width:thin]")}>
          {!plegado && <p className="mb-2 truncate px-3 text-13 text-texto-tenue">{empresa}</p>}
          {lista(plegado)}
        </div>

        {conChat && (
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(CHAT.alternar))}
            aria-label={nuevos > 0 ? `Chat de la obra, ${nuevos} sin ver` : "Chat de la obra"}
            title={plegado ? "Chat de la obra" : undefined}
            className={cx(
              "relative mb-3 flex h-10 shrink-0 cursor-pointer items-center gap-3 rounded-fila border border-borde-fuerte bg-superficie text-15 transition-colors duration-150 hover:bg-hundido",
              plegado ? "w-10 justify-center" : "px-3",
            )}
          >
            <MessageSquare size={20} strokeWidth={TRAZO} aria-hidden className="shrink-0" />
            {!plegado && "Chat de la obra"}
            {nuevos > 0 && (
              <span className={cx("rounded-full bg-primario px-1.5 text-13 text-sobre-primario tabular-nums", plegado ? "absolute -top-1.5 -right-1.5" : "ml-auto")}>{nuevos}</span>
            )}
          </button>
        )}
        <div className={cx("border-t border-borde pt-3", !plegado && "pl-3")}>{cuenta(plegado)}</div>
      </aside>

      {/* Teléfono: una barra arriba y el menú como cajón. El lado derecho es del botón del chat. */}
      <header className="sticky top-0 z-20 flex h-14 items-center gap-1 border-b border-borde bg-superficie px-2 md:hidden">
        <Dialog.Root open={cajon} onOpenChange={setCajon}>
          <Dialog.Trigger
            aria-label="Abrir el menú"
            className="flex size-11 cursor-pointer items-center justify-center rounded-full text-texto hover:bg-hundido"
          >
            <IconoMenu size={20} strokeWidth={TRAZO} aria-hidden />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Backdrop className="fixed inset-0 z-30 bg-velo transition-opacity duration-200 ease-salida data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
            <Dialog.Popup className="fixed inset-y-0 left-0 z-40 flex w-72 max-w-[85vw] flex-col bg-superficie px-3 py-3 shadow-flota transition-transform duration-[240ms] ease-salida data-[ending-style]:-translate-x-full data-[starting-style]:-translate-x-full">
              <div className="flex h-10 items-center justify-between pl-2">
                <Dialog.Title className="flex items-center gap-2.5 text-15 font-medium">
                  <Marca className="size-6 text-primario" />
                  La plataforma
                </Dialog.Title>
                <Dialog.Close
                  aria-label="Cerrar el menú"
                  className="flex size-10 cursor-pointer items-center justify-center rounded-full text-texto-suave hover:bg-hundido"
                >
                  <X size={20} strokeWidth={TRAZO} aria-hidden />
                </Dialog.Close>
              </div>
              <div className="mt-4 mb-3 min-h-0 flex-1 overflow-y-auto">
                <p className="mb-2 truncate px-3 text-13 text-texto-tenue">{empresa}</p>
                {lista(false, () => setCajon(false))}
              </div>
              <div className="border-t border-borde pt-3 pl-3">{cuenta(false)}</div>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
        <span className="flex items-center gap-2 text-15 font-medium">
          <Marca className="size-5 text-primario" />
          La plataforma
        </span>
      </header>
    </Tooltip.Provider>
  );
}
