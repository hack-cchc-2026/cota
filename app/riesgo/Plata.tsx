import { campo, rotulo } from "@/app/_ui/estilos";

export const soloNumero = (texto: string) => Number(texto.replace(/\D/g, "")) || 0;
export const conPuntos = (n: number) => `$${String(n).replace(/\B(?=(\d{3})+$)/g, ".")}`;

/** Un campo en pesos. Con `alVaciar`, dejarlo en blanco significa que no se sabe. */
export function Plata({
  nombre,
  valor,
  cambiar,
  ayuda,
  alVaciar,
}: {
  nombre: string;
  valor: number | null;
  cambiar: (valor: number) => void;
  ayuda?: string;
  alVaciar?: () => void;
}) {
  return (
    <label className={rotulo}>
      {nombre}
      <input
        inputMode="numeric"
        value={valor === null ? "" : conPuntos(valor)}
        onChange={(e) => (alVaciar && !/\d/.test(e.target.value) ? alVaciar() : cambiar(Math.min(99_999_999_999, soloNumero(e.target.value))))}
        className={campo}
      />
      {ayuda && <span className="mt-1 block font-normal text-texto-suave">{ayuda}</span>}
    </label>
  );
}
