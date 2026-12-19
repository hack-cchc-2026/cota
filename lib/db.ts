import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/prisma/generated/client";

// Las consultas no se hacen directo desde las pantallas ni desde las herramientas
// del agente: pasan por lib/permisos/, que filtra por lo que cada parte puede ver.

function crearCliente(): PrismaClient {
  const url = process.env["DATABASE_URL"];
  if (!url) {
    throw new Error("Falta DATABASE_URL. Copia .env.example a .env y complétala.");
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
}

// En desarrollo Next recarga los módulos: sin esto cada recarga abriría conexiones nuevas.
const global = globalThis as unknown as { db?: PrismaClient };

export const db = global.db ?? crearCliente();

if (process.env.NODE_ENV !== "production") {
  global.db = db;
}
