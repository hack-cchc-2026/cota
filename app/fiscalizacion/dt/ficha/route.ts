import { carpetaDelPase, fichaDe, paseActual, registrar } from "@/lib/fiscalizacion/acceso";
import { fichaEnPdf } from "@/lib/fiscalizacion/pdf";

// La ficha del contratista en la obra, en PDF, para el fiscalizador.
export async function GET() {
  const pase = await paseActual();
  if (!pase) return new Response("Esta fiscalización ya no está abierta.", { status: 404 });
  const pdf = await fichaEnPdf(fichaDe(await carpetaDelPase(pase)));
  await registrar(pase, "descarga_de_fiscalizacion", { nombre: "Ficha del contratista" });
  return new Response(new Uint8Array(pdf), {
    headers: {
      "cache-control": "private, no-store",
      "content-type": "application/pdf",
      "content-disposition": 'attachment; filename="ficha-del-contratista.pdf"',
    },
  });
}
