import "dotenv/config";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { db } from "@/lib/db";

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
  await db.$disconnect();
  if (empresas > 0) return;
  console.log("La base está vacía: se cargan los datos inventados de la demo.");
  const carga = spawnSync("pnpm", ["db:seed", "--borrar-todo"], { stdio: "inherit" });
  if (carga.status !== 0) throw new Error("No se pudieron cargar los datos inventados.");
}

async function main() {
  await cargarSiEstaVacia();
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
