import Link from "next/link";
import { boton, campo, cx, enlace, rotulo } from "@/app/_ui/estilos";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado } from "@/app/_ui/Pagina";
import { db } from "@/lib/db";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import { agregarContratista } from "./acciones";
import { FALLAS, type Falla } from "./fallas";

export default async function AgregarContratista({ searchParams }: PageProps<"/administrador/contratista">) {
  const sesion = await exigirUsuario("administrador_obra");
  const [{ falla, obra: pedida }, obras] = await Promise.all([
    searchParams,
    db.obra.findMany({ where: alcance(sesion.quien).obras, orderBy: { creadaEn: "asc" }, select: { id: true, nombre: true } }),
  ]);
  const mensaje = typeof falla === "string" && falla in FALLAS ? FALLAS[falla as Falla] : null;

  return (
    <Marco sesion={sesion}>
      <Encabezado
        volver={{ href: "/administrador", nombre: "Obras" }}
        titulo="Agregar un contratista"
        estado="Primero la empresa y quién entra por ella. Después subes el contrato marco y el agente saca de ahí las reglas con que revisa a su gente."
      />
      {mensaje && (
        <Aviso tono="mal" className="mt-7">
          {mensaje}
        </Aviso>
      )}
      <form action={agregarContratista} className="mt-7 max-w-xl space-y-5">
        {obras.length === 1 ? (
          <input type="hidden" name="obraId" value={obras[0]!.id} />
        ) : (
          <label className={rotulo}>
            Obra
            <select name="obraId" required defaultValue={typeof pedida === "string" ? pedida : undefined} className={campo}>
              {obras.map((obra) => (
                <option key={obra.id} value={obra.id}>
                  {obra.nombre}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className={rotulo}>
          Razón social del contratista
          <input name="razonSocial" required minLength={3} maxLength={120} className={campo} />
        </label>
        <label className={rotulo}>
          RUT de la empresa
          <input name="rut" required maxLength={14} placeholder="77.123.456-7" className={campo} />
        </label>
        <label className={rotulo}>
          Nombre de quien entra por el contratista
          <input name="nombre" required minLength={5} maxLength={120} autoComplete="off" className={campo} />
        </label>
        <label className={rotulo}>
          Su correo
          <input name="email" type="email" required maxLength={160} autoComplete="off" className={campo} />
        </label>
        <p className="max-w-[60ch] text-13 text-texto-suave">
          En esta demostración no se manda una invitación por correo: esa persona entra desde la pantalla de entrada.
        </p>
        <button className={cx(boton("principal"))}>Agregar y subir su contrato marco</button>
      </form>
      <p className="mt-7 text-15 text-texto-suave">
        ¿Es para una obra que todavía no está en la plataforma?{" "}
        <Link href="/administrador/obra" className={enlace}>
          Ver la puesta en marcha y crear una obra
        </Link>
      </p>
    </Marco>
  );
}
