import "dotenv/config";
import { pathToFileURL } from "node:url";
import type { db as Base } from "@/lib/db";

// El portero de Edificio Torre B, de Constructora Andes. Inventado. Solo inserta: si ya
// existe, no lo toca.
export const PORTERO = {
  id: "portero",
  nombre: "Segundo Araya Valdebenito",
  email: "porteria.torreb@constructoraandes.example",
} as const;

export async function cargarPortero(db: typeof Base) {
  if (await db.usuario.findUnique({ where: { id: PORTERO.id } })) return false;
  const obra = await db.obra.findUnique({ where: { id: "torre-b" } });
  if (!obra) return false;
  await db.usuario.create({
    data: { ...PORTERO, rol: "portero", empresaId: obra.mandanteId, obras: { connect: { id: obra.id } } },
  });
  return true;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  void import("@/lib/db").then(async ({ db }) => {
    console.log((await cargarPortero(db)) ? "Portero cargado." : "El portero ya estaba, o falta la obra.");
    await db.$disconnect();
  });
}
