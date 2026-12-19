import type { db as Base } from "@/lib/db";

// Una sanción de ejemplo, para que el administrador de obra tenga algo que decidir desde el
// primer día: el contrato de Sergio Valdés (caso 10) sigue sin la firma del trabajador, al
// contratista se le pidió tres veces y no respondió. La cláusula undécima del contrato marco
// permite amonestar por entregar documentos fuera de plazo.
const momento = (iso: string) => new Date(`${iso}-03:00`);
const comun = { obraId: "torre-b", contratoMarcoId: "marco-pintura", asignacionId: "asignacion-10" };

export async function cargarAmonestacion(db: typeof Base) {
  await db.aviso.createMany({
    data: [
      {
        ...comun,
        tipo: "aviso",
        paraEmpresaId: "soto",
        asunto: "Torre B: falta la firma de Sergio Valdés en su contrato",
        texto:
          "Don Luis, revisé el contrato de Sergio Valdés Orellana para Edificio Torre B. Calza con el contrato marco, pero está firmado solo por usted: falta la firma del trabajador. Suba el contrato firmado por los dos para que pueda entrar a la obra.",
        creadoEn: momento("2026-11-05T09:05:00"),
        leidoEn: momento("2026-11-05T12:40:00"),
      },
      {
        ...comun,
        tipo: "recordatorio",
        paraEmpresaId: "soto",
        asunto: "Torre B: sigue pendiente el contrato firmado de Sergio Valdés",
        texto:
          "Don Luis, el contrato de Sergio Valdés Orellana sigue sin la firma del trabajador. Se lo pedí el 5 de noviembre. Mientras no llegue firmado por los dos, no puede entrar a Edificio Torre B.",
        creadoEn: momento("2026-11-12T09:00:00"),
      },
      {
        ...comun,
        tipo: "recordatorio",
        paraEmpresaId: "soto",
        asunto: "Torre B: tercer aviso por el contrato de Sergio Valdés",
        texto:
          "Don Luis, es el tercer aviso por el contrato de Sergio Valdés Orellana, que sigue sin la firma del trabajador. Si no llega, le voy a proponer al administrador de obra una amonestación escrita, como dice la cláusula undécima del contrato.",
        creadoEn: momento("2026-11-19T09:00:00"),
      },
      {
        ...comun,
        tipo: "escalamiento",
        paraEmpresaId: "andes",
        asunto: "Pinturas Soto no responde por el contrato de Sergio Valdés",
        texto:
          "Pinturas Soto Limitada no ha entregado el contrato de Sergio Valdés Orellana firmado por el trabajador. Se le pidió el 5 de noviembre y se le recordó el 12 y el 19. Dejé una propuesta de amonestación escrita para que usted la decida.",
        creadoEn: momento("2026-11-20T09:00:00"),
      },
    ],
  });
  await db.propuesta.create({
    data: {
      ...comun,
      tipo: "amonestacion",
      fundamento:
        "Pinturas Soto Limitada no entrega el contrato de Sergio Valdés Orellana firmado por el trabajador. Se le pidió el 5 de noviembre de 2026 y se le recordó el 12 y el 19, sin respuesta. La cláusula undécima del contrato marco, número 1, permite una amonestación escrita por entregar documentos fuera de plazo. El trabajador no ha entrado a la obra.",
      creadaEn: momento("2026-11-20T09:00:00"),
    },
  });
}

/** Lo mismo para una base que se cargó antes de que existiera el ejemplo. No borra nada. */
export async function completarAmonestacion(db: typeof Base) {
  const [caso, yaEsta] = await Promise.all([
    db.asignacion.count({ where: { id: "asignacion-10", contratoMarcoId: "marco-pintura" } }),
    db.propuesta.count({ where: { tipo: "amonestacion", asignacionId: "asignacion-10" } }),
  ]);
  if (caso === 0 || yaEsta > 0) return false;
  await cargarAmonestacion(db);
  return true;
}
