import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { salir } from "@/app/entrar/acciones";
import { avisosPorLeer } from "@/lib/avisos";
import { chatDe } from "@/lib/chat";
import { AvisosDePorteria } from "./AvisosDePorteria";
import type { Sesion } from "@/lib/sesion";
import type { Rol } from "@/prisma/generated/enums";
import { Chat } from "./Chat";
import { boton, cx } from "./estilos";
import { NOMBRE_DE_ROL } from "./formato";
import { Marca } from "./Marca";
import { Menu, type Destino } from "./Menu";

// Solo las pantallas que existen. Una sección nueva se agrega aquí cuando ya tiene su página.
const DESTINOS: Record<Rol, Destino[]> = {
  administrador_obra: [
    { href: "/administrador", nombre: "Inicio", icono: "inicio" },
    { href: "/obras", nombre: "Todas las obras", icono: "obras" },
    { href: "/casos", nombre: "Casos", icono: "casos" },
    { href: "/trabajadores", nombre: "Trabajadores", icono: "gente", tambien: ["/legajo", "/expediente"] },
    { href: "/cierre", nombre: "Cierre de mes", icono: "mes" },
    { href: "/propuestas", nombre: "Sanciones", icono: "sancion" },
    { href: "/riesgo", nombre: "Análisis de retención", icono: "riesgo" },
    { href: "/asistencia", nombre: "Asistencia", icono: "dia" },
    { href: "/porteria", nombre: "Portería", icono: "porteria" },
    { href: "/fiscalizacion", nombre: "Fiscalización", icono: "fiscalizacion" },
    { href: "/reporte", nombre: "Reporte del mes", icono: "contrato" },
    { href: "/alertas", nombre: "Alertas", icono: "alerta" },
    { href: "/agente", nombre: "Agente", icono: "agente", tambien: ["/criterios"], accesorio: true },
    { href: "/semana", nombre: "La semana del agente", icono: "semana", accesorio: true },
  ],
  administrativo_obra: [
    { href: "/administrativo", nombre: "Inicio", icono: "inicio" },
    { href: "/obras", nombre: "Todas las obras", icono: "obras" },
    { href: "/casos", nombre: "Casos", icono: "casos" },
    { href: "/trabajadores", nombre: "Trabajadores", icono: "gente", tambien: ["/legajo", "/expediente"] },
    { href: "/cierre", nombre: "Cierre de mes", icono: "mes" },
    { href: "/propuestas", nombre: "Sanciones", icono: "sancion" },
    { href: "/asistencia", nombre: "Asistencia", icono: "dia" },
    { href: "/porteria", nombre: "Portería", icono: "porteria" },
    { href: "/fiscalizacion", nombre: "Fiscalización", icono: "fiscalizacion" },
    { href: "/reporte", nombre: "Reporte del mes", icono: "contrato" },
    { href: "/alertas", nombre: "Alertas", icono: "alerta" },
    { href: "/agente", nombre: "Agente", icono: "agente", tambien: ["/criterios"], accesorio: true },
    { href: "/semana", nombre: "La semana del agente", icono: "semana", accesorio: true },
  ],
  contratista: [
    { href: "/contratista", nombre: "Inicio", icono: "inicio" },
    { href: "/obras", nombre: "Mi semáforo", icono: "obras" },
    { href: "/casos", nombre: "Casos", icono: "casos" },
    { href: "/trabajadores", nombre: "Mi gente", icono: "gente", tambien: ["/legajo"] },
    { href: "/contratista/ficha", nombre: "Ficha del día", icono: "dia" },
    { href: "/contratista/ausencias", nombre: "Permisos y faltas", icono: "ausencia" },
    { href: "/contratista/cierre", nombre: "Cierre de mes", icono: "mes" },
    { href: "/propuestas", nombre: "Sanciones", icono: "sancion" },
    { href: "/contratista/contratos", nombre: "Mis contratos", icono: "contrato", tambien: ["/contrato-marco"] },
    { href: "/contratista/cargar", nombre: "Cargar trabajador", icono: "cargar", tambien: ["/contratista/carpeta"] },
    { href: "/alertas", nombre: "Avisos", icono: "alerta" },
    { href: "/contratista/metas", nombre: "Metas", icono: "meta", accesorio: true },
    { href: "/semana", nombre: "La semana del agente", icono: "semana", accesorio: true },
  ],
  portero: [{ href: "/porteria", nombre: "Portería", icono: "porteria" }],
};

/**
 * El marco de toda pantalla con sesión. Con cuenta: menú a la izquierda y el trabajo sobre
 * una sola superficie. El trabajador entra desde el teléfono y ve una columna, sin menú.
 */
export async function Marco({
  sesion,
  lienzo = false,
  children,
}: {
  sesion: Sesion;
  /** Sin la hoja blanca de fondo: para las pantallas hechas de tarjetas. */
  lienzo?: boolean;
  children: ReactNode;
}) {
  if (sesion.quien.tipo === "trabajador") {
    return (
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col bg-superficie sm:my-4 sm:min-h-[calc(100dvh-2rem)] sm:rounded-grande sm:border sm:border-borde">
        <header className="flex h-14 items-center justify-between border-b border-borde pr-2 pl-5">
          <span className="flex items-center gap-2 text-15 font-medium">
            <Marca className="size-5 text-primario" />
            Mi carpeta
          </span>
          <form action={salir}>
            <button className={boton("fantasma")}>Salir</button>
          </form>
        </header>
        <main className="@container flex-1 px-5 py-7">{children}</main>
      </div>
    );
  }

  const { rol } = sesion.quien;
  // La portería no recibe avisos: para ella no hay chat.
  const conChat = rol !== "portero";
  const [almacen, porLeer, chat] = await Promise.all([
    cookies(),
    avisosPorLeer(sesion.quien),
    conChat ? chatDe(sesion.quien) : null,
  ]);
  const plegado = almacen.get("menu")?.value === "plegado";
  const destinos = DESTINOS[rol].map((destino) =>
    destino.href === "/alertas" && porLeer > 0 ? { ...destino, nombre: `${destino.nombre} (${porLeer})` } : destino,
  );
  return (
    <div className="min-h-dvh md:flex">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-primario focus:px-4 focus:py-2.5 focus:text-15 focus:font-medium focus:text-sobre-primario"
      >
        Ir al contenido
      </a>
      {rol !== "portero" && <AvisosDePorteria />}
      <Menu
        destinos={destinos}
        nombre={sesion.nombre}
        rol={NOMBRE_DE_ROL[rol]}
        empresa={"empresa" in sesion ? sesion.empresa : ""}
        plegadoAlEntrar={plegado}
        salir={salir}
      />
      <div className="min-w-0 flex-1 md:py-2 md:pr-2">
        <main
          id="contenido"
          tabIndex={-1}
          className={cx(
            "@container outline-none min-h-[calc(100dvh-3.5rem)] md:min-h-[calc(100dvh-1rem)]",
            lienzo
              ? "px-4 py-6 md:px-5 md:py-6"
              : "bg-superficie px-5 py-7 md:rounded-grande md:border md:border-borde md:px-10 md:py-9",
            // El botón del chat flota abajo en pantallas medianas: se le deja su espacio al final.
            conChat && "md:max-xl:pb-20",
          )}
        >
          {children}
        </main>
      </div>
      {chat && <Chat inicial={chat} esContratista={rol === "contratista"} />}
    </div>
  );
}
