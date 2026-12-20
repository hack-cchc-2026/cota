import { fechaEnChile } from "@/lib/reglas/fechas";

// Cada vez que el portero pregunta por alguien que no puede entrar, el agente anota un paso en su
// caso. En la tarjeta, los intentos seguidos de la misma persona, el mismo día y por el mismo
// motivo se leen en una sola línea. Los pasos guardados no se tocan: son el registro.

type Paso = { cuando: Date; texto: string; dePersona?: boolean; clave?: string | null };

type Intento = { forma: "no_pudo" | "suspendido"; nombre: string; hora: string; motivo: string; avisados: string | null };

// Las frases que escribe agente/porteria.ts.
const NO_PUDO = /^(.+) no pudo entrar a las (\d{1,2}:\d{2}): (.+?)\. Avisé a (.+)\.$/;
const SUSPENDIDO = /^(.+) intentó entrar a las (\d{1,2}:\d{2}) y la portería no lo dejó pasar: (.+)\.$/;

function intentoDe({ texto, dePersona }: Paso): Intento | null {
  if (dePersona) return null;
  const noPudo = NO_PUDO.exec(texto);
  if (noPudo) return { forma: "no_pudo", nombre: noPudo[1], hora: noPudo[2], motivo: noPudo[3], avisados: noPudo[4] };
  const suspendido = SUSPENDIDO.exec(texto);
  if (suspendido) return { forma: "suspendido", nombre: suspendido[1], hora: suspendido[2], motivo: suspendido[3], avisados: null };
  return null;
}

const mismo = (a: Intento, b: Intento) =>
  a.forma === b.forma && a.nombre === b.nombre && a.motivo === b.motivo && a.avisados === b.avisados;

function enUnaLinea(intentos: Intento[], cuantas: string): string {
  const [primero, ultimo] = [intentos[0], intentos.at(-1)!];
  const horas =
    primero.hora === ultimo.hora ? `todas a las ${primero.hora}` : `la primera a las ${primero.hora} y la última a las ${ultimo.hora}`;
  if (primero.forma === "suspendido") {
    return `${primero.nombre} intentó entrar ${cuantas}, ${horas}, y la portería no lo dejó pasar: ${primero.motivo}.`;
  }
  // Portería deja un solo aviso por persona y día a cada empresa, y lo actualiza en cada intento.
  return `${primero.nombre} no pudo entrar ${cuantas}, ${horas}: ${primero.motivo}. Avisé a ${primero.avisados} una sola vez y fui sumando cada intento al mismo aviso.`;
}

export function juntarIntentos<P extends Paso>(pasos: P[], hoy: string = fechaEnChile()): P[] {
  const vistos: P[] = [];
  let grupo: { pasos: P[]; intentos: Intento[]; dia: string } | null = null;
  const cerrar = () => {
    if (!grupo) return;
    const { pasos: delGrupo, intentos, dia } = grupo;
    if (delGrupo.length === 1) vistos.push(delGrupo[0]);
    else {
      const cuantas = `${delGrupo.length} veces${dia === hoy ? " hoy" : ""}`;
      vistos.push({ ...delGrupo.at(-1)!, texto: enUnaLinea(intentos, cuantas) });
    }
    grupo = null;
  };
  for (const paso of pasos) {
    const intento = intentoDe(paso);
    const dia = fechaEnChile(paso.cuando);
    if (intento && grupo && grupo.dia === dia && mismo(grupo.intentos[0], intento)) {
      grupo.pasos.push(paso);
      grupo.intentos.push(intento);
      continue;
    }
    cerrar();
    if (intento) grupo = { pasos: [paso], intentos: [intento], dia };
    else vistos.push(paso);
  }
  cerrar();
  return vistos;
}
