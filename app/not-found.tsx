import Link from "next/link";
import { boton } from "./_ui/estilos";
import { Marca } from "./_ui/Marca";

/** Una dirección que no existe, o algo que no está entre lo que puede ver quien lo pide: se dice igual. */
export default function NoEncontrada() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-12">
      <Marca className="size-9 text-primario" />
      <h1 className="mt-5 text-28 font-medium text-balance">No encontramos esta página</h1>
      <p className="mt-3 text-16 text-texto-suave">
        Puede que el enlace esté incompleto, que lo hayan cambiado o que no sea de una obra tuya. Vuelve al inicio y búscalo
        desde ahí.
      </p>
      <Link href="/" className={`${boton("principal")} mt-6 self-start`}>
        Volver al inicio
      </Link>
    </main>
  );
}
