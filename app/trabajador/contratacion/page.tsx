import Link from "next/link";
import { boton, campo, enlace, rotulo } from "@/app/_ui/estilos";
import { Marco } from "@/app/_ui/Marco";
import { Aviso } from "@/app/_ui/Pagina";
import { AFP, carpetaDelTrabajador, mensajeDeFalla, SALUD, TIPOS_DE_CUENTA } from "@/lib/carpeta";
import { alcance } from "@/lib/permisos";
import { exigirTrabajador } from "@/lib/sesion";
import { guardarContratacion } from "../acciones";

export default async function DatosParaElContrato({ searchParams }: PageProps<"/trabajador/contratacion">) {
  const sesion = await exigirTrabajador();
  const carpeta = await carpetaDelTrabajador(alcance(sesion.quien));
  if (!carpeta) return null;
  const mensaje = mensajeDeFalla((await searchParams).falla);
  const { contratacion, contratado, empleador } = carpeta;
  const isapre = contratacion?.salud?.startsWith("Isapre ") ? contratacion.salud.slice("Isapre ".length) : "";

  return (
    <Marco sesion={sesion}>
      <Link href="/trabajador" className={`${enlace} inline-block py-2.5`}>
        Volver a mi carpeta
      </Link>
      <h1 className="mt-4 text-28 font-medium">Datos para tu contrato</h1>
      <p className="mt-1.5 text-16 text-texto-suave">
        Tu previsión, tu salud y dónde te pagan. Se piden recién ahora, para hacer tu contrato, y los ve solo{" "}
        {empleador}.
      </p>
      {mensaje && (
        <Aviso tono="mal" className="mt-5">
          {mensaje}
        </Aviso>
      )}
      {!contratado ? (
        <Aviso tono="neutro" className="mt-6">
          Todavía no hace falta: estos datos se piden cuando tu empleador acepta tu solicitud.
        </Aviso>
      ) : (
        <form action={guardarContratacion} className="mt-6 max-w-md space-y-5">
          <label className={rotulo}>
            AFP
            <select name="afp" required defaultValue={contratacion?.afp ?? ""} className={campo}>
              <option value="" disabled>
                Elige una
              </option>
              {AFP.map((nombre) => (
                <option key={nombre}>{nombre}</option>
              ))}
            </select>
          </label>
          <label className={rotulo}>
            Salud
            <select name="salud" required defaultValue={contratacion?.salud ? (isapre ? "Isapre" : contratacion.salud) : ""} className={campo}>
              <option value="" disabled>
                Elige una
              </option>
              {SALUD.map((nombre) => (
                <option key={nombre}>{nombre}</option>
              ))}
            </select>
          </label>
          <label className={rotulo}>
            Si es isapre, cuál
            <input name="isapre" defaultValue={isapre} className={campo} />
          </label>
          <label className={rotulo}>
            Banco
            <input name="banco" defaultValue={contratacion?.banco ?? ""} className={campo} />
          </label>
          <label className={rotulo}>
            Tipo de cuenta
            <select name="tipoCuenta" defaultValue={contratacion?.tipoCuenta ?? ""} className={campo}>
              <option value="">Sin cuenta todavía</option>
              {TIPOS_DE_CUENTA.map((nombre) => (
                <option key={nombre}>{nombre}</option>
              ))}
            </select>
          </label>
          <label className={rotulo}>
            Número de cuenta
            <input name="numeroCuenta" inputMode="numeric" autoComplete="off" defaultValue={contratacion?.numeroCuenta ?? ""} className={campo} />
          </label>
          <button className={boton("principal")}>{contratacion ? "Guardar los cambios" : "Guardar"}</button>
        </form>
      )}
    </Marco>
  );
}
