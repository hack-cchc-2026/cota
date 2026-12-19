import Link from "next/link";
import { enlace } from "@/app/_ui/estilos";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado } from "@/app/_ui/Pagina";
import { exigirUsuario } from "@/lib/sesion";
import { Carpeta } from "./Carpeta";

export default async function SoltarLaCarpeta() {
  const sesion = await exigirUsuario("contratista");
  return (
    <Marco sesion={sesion} lienzo>
      <Encabezado
        volver={{ href: "/trabajadores", nombre: "Mi gente" }}
        titulo="Cargar una carpeta"
        estado="Suelta todos los archivos de tus trabajadores de una vez. El agente los lee, dice de quién es cada uno y qué le falta a cada persona."
      />
      <Aviso className="mt-6">
        Ejemplo: esta pantalla todavía no lee tus archivos ni guarda nada. Lo que muestra sale de una carpeta inventada, para
        ver cómo trabaja el agente. Para cargar de verdad, usa{" "}
        <Link href="/contratista/cargar" className={enlace}>
          el formulario por trabajador
        </Link>
        .
      </Aviso>
      <Carpeta />
    </Marco>
  );
}
