import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// Para saber desde afuera si el servicio está arriba: responde si la web llega a la base y
// cuánto lleva esperando el evento más antiguo de la cola. No entrega ningún dato de la obra.
export async function GET() {
  try {
    const masAntiguo = await db.evento.findFirst({
      where: { estado: "pendiente", disponibleEn: { lte: new Date() } },
      orderBy: { disponibleEn: "asc" },
      select: { disponibleEn: true },
    });
    const espera = masAntiguo ? Math.round((Date.now() - masAntiguo.disponibleEn.getTime()) / 1000) : 0;
    return Response.json({ ok: true, colaEsperaSegundos: espera }, { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ ok: false }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
