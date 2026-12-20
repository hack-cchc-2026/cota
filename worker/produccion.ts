import "dotenv/config";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { db } from "@/lib/db";
import { completarAmonestacion } from "@/prisma/amonestacion";
import { completarAnexo } from "@/prisma/anexo";
import { completarNomina } from "@/prisma/carpeta";
import { cargarPortero } from "@/prisma/porteria";
import { completarAromos } from "@/prisma/aromos";
import { completarCasos } from "@/prisma/casos";
import { completarHorario } from "@/prisma/horario";
import { completarPrecio } from "@/prisma/precio";
import { cargarNoviembre } from "@/prisma/noviembre";
import { recuperarTrasReinicio } from "./cola";

// En el despliegue, la web y el proceso de fondo corren en el mismo servicio porque
// comparten la carpeta de archivos subidos. Si uno de los dos se cae, se detiene el otro y
// se sale con error, para que el servicio se reinicie completo y no quede a medias.

const procesos: ChildProcess[] = [];
let saliendo = false;

function detener(codigo: number) {
  if (saliendo) return;
  saliendo = true;
  process.exitCode = codigo;
  for (const proceso of procesos) proceso.kill("SIGTERM");
}

// Una base recién creada parte con los datos inventados de la demo. Solo si está vacía,
// porque la carga borra todo lo que encuentra.
async function cargarSiEstaVacia() {
  const empresas = await db.empresa.count();
  if (empresas > 0) {
    await completarNoviembre();
    if (await completarAmonestacion(db)) console.log("Se agrega la amonestación de ejemplo.");
    if (await completarAnexo(db)) console.log("Se agrega el anexo de traslado de la demo.");
    // El cierre de noviembre de Pinturas Soto no se deja en la cola al arrancar: en la demo la
    // planilla la sube el contratista en vivo, y así el agente cierra el mes frente al jurado.
    if (await completarHorario(db)) console.log("Se agrega el horario de la obra al contrato marco.");
    if (await completarPrecio(db)) console.log("Se agrega el precio al contrato marco.");
    if (await completarNomina(db)) console.log("Se agrega la nómina de la carpeta de la demo.");
    if (await cargarPortero(db)) console.log("Se agrega el portero de la obra.");
    if (await completarAromos(db)) console.log("Se agrega la segunda obra, Condominio Los Aromos.");
    for (const agregado of await completarCasos(db)) console.log(`Se agregan ${agregado}.`);
    await db.$disconnect();
    return;
  }
  await db.$disconnect();
  console.log("La base está vacía: se cargan los datos inventados de la demo.");
  const carga = spawnSync("pnpm", ["db:seed", "--borrar-todo"], { stdio: "inherit" });
  if (carga.status !== 0) throw new Error("No se pudieron cargar los datos inventados.");
}

// Una base cargada antes de que existiera el cierre de mes no tiene la asistencia de noviembre.
// Se agrega sin borrar nada, y solo si están los trabajadores de la demo y el mes sigue vacío.
async function completarNoviembre() {
  const [gente, dias] = await Promise.all([
    db.asignacion.count({ where: { id: { in: ["asignacion-01", "asignacion-02", "asignacion-04"] } } }),
    db.registroDia.count({ where: { obraId: "torre-b", fecha: { lt: new Date("2026-12-01T00:00:00Z") } } }),
  ]);
  if (gente < 3 || dias > 0) return;
  console.log("Se agrega la asistencia inventada de noviembre de 2026.");
  await cargarNoviembre(db);
}

async function main() {
  await cargarSiEstaVacia();
  const recuperados = await recuperarTrasReinicio();
  if (recuperados > 0) console.log(`Vuelven a la cola ${recuperados} eventos que el reinicio dejó a medias.`);
  for (const senal of ["SIGINT", "SIGTERM"] as const) process.on(senal, () => detener(0));
  for (const comando of ["start", "worker"]) {
    const proceso = spawn("pnpm", [comando], { stdio: "inherit" });
    proceso.on("exit", (codigo) => detener(codigo === 0 && saliendo ? 0 : 1));
    proceso.on("error", () => detener(1));
    procesos.push(proceso);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
