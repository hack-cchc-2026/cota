import { spawn } from "node:child_process";

// En el despliegue, la web y el proceso de fondo corren en el mismo servicio porque
// comparten la carpeta de archivos subidos. Si uno de los dos se cae, se detiene el otro y
// se sale con error, para que el servicio se reinicie completo y no quede a medias.

const procesos = [
  spawn("pnpm", ["start"], { stdio: "inherit" }),
  spawn("pnpm", ["worker"], { stdio: "inherit" }),
];

let saliendo = false;
function detener(codigo: number) {
  if (saliendo) return;
  saliendo = true;
  process.exitCode = codigo;
  for (const proceso of procesos) proceso.kill("SIGTERM");
}

for (const proceso of procesos) {
  proceso.on("exit", (codigo) => detener(codigo === 0 && saliendo ? 0 : 1));
  proceso.on("error", () => detener(1));
}
for (const senal of ["SIGINT", "SIGTERM"] as const) process.on(senal, () => detener(0));
