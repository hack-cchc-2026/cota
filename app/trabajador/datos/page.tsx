import Link from "next/link";
import { boton, campo, enlace, rotulo } from "@/app/_ui/estilos";
import { rutConPuntos } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso } from "@/app/_ui/Pagina";
import { carpetaDelTrabajador, mensajeDeFalla } from "@/lib/carpeta";
import { alcance } from "@/lib/permisos";
import { exigirTrabajador } from "@/lib/sesion";
import { guardarDatos } from "../acciones";

export default async function MisDatos({ searchParams }: PageProps<"/trabajador/datos">) {
  const sesion = await exigirTrabajador();
  const carpeta = await carpetaDelTrabajador(alcance(sesion.quien));
  if (!carpeta) return null;
  const mensaje = mensajeDeFalla((await searchParams).falla);
  const { trabajador } = carpeta;

  return (
    <Marco sesion={sesion}>
      <Link href="/trabajador" className={`${enlace} inline-block py-2.5`}>
        Volver a mi carpeta
      </Link>
      <h1 className="mt-4 text-28 font-medium">Mis datos</h1>
      <p className="mt-1.5 text-16 text-texto-suave">
        Solo lo necesario para tu ingreso. Tu previsión, tu salud y tu cuenta del banco no se piden aquí.
      </p>
      {mensaje && (
        <Aviso tono="mal" className="mt-5">
          {mensaje}
        </Aviso>
      )}
      <form action={guardarDatos} className="mt-6 max-w-md space-y-5">
        <p className="text-16">
          <span className={rotulo}>Nombre</span>
          {trabajador.nombre}
        </p>
        {trabajador.rut ? (
          <p className="text-16">
            <span className={rotulo}>RUT</span>
            {rutConPuntos(trabajador.rut)}
          </p>
        ) : (
          <label className={rotulo}>
            RUT
            <input name="rut" required inputMode="text" autoComplete="off" placeholder="12.345.678-9" className={campo} />
          </label>
        )}
        <label className={rotulo}>
          Teléfono
          <input name="telefono" type="tel" defaultValue={trabajador.telefono ?? ""} className={campo} />
        </label>
        <label className={rotulo}>
          Correo personal, para recibir copia de lo que firmes
          <input name="email" type="email" defaultValue={trabajador.email ?? ""} className={campo} />
        </label>
        <button className={boton("principal")}>Guardar mis datos</button>
      </form>
    </Marco>
  );
}
