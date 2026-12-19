import type { Caso } from "@/app/_ui/Caso";

// Casos inventados para ver la forma de la tarjeta mientras los casos reales no se guardan.
// No salen de la base ni del agente: se reemplazan por los reales cuando existan.

const dia = (fecha: string) => new Date(`${fecha}T12:00:00-03:00`);

const anexoDeProrroga = (trabajador: string, rut: string) => `Anexo de contrato de trabajo

En Santiago, a 19 de diciembre de 2026, entre Pinturas Soto Limitada, RUT 77.153.294-2, representada por don Luis Soto Bravo, en adelante «el Empleador»; y ${trabajador}, cédula de identidad ${rut}, en adelante «el Trabajador», se acuerda el siguiente anexo al contrato de trabajo vigente entre las partes:

Primero: Plazo. Las partes acuerdan extender la vigencia del contrato hasta el 30 de abril de 2027, fecha de término de la faena de pintura en la obra Edificio Torre B.

Segundo: Lugar de trabajo. Los servicios se siguen prestando en la obra Edificio Torre B, ubicada en Avenida Los Canelos 1450, comuna de La Florida, Santiago.

Tercero: En todo lo no modificado por este anexo, sigue vigente el contrato de trabajo.

Firma del Empleador: ____________________

Firma del Trabajador: ____________________`;

const vencenTres = (paraQuien: "contratista" | "constructora"): Caso => ({
  id: "vencen-tres-contratos",
  titulo: "Tres contratos de Pinturas Soto terminan el 24 de diciembre",
  detalle:
    "Los contratos de Rosa Cárdenas, Pablo Henríquez y Nelson Aravena son a plazo y terminan en 5 días. La faena de pintura sigue hasta el 30 de abril de 2027.",
  tono: "ojo",
  sello: "Vence en 5 días",
  consecuencia:
    paraQuien === "contratista"
      ? "Desde el 25 de diciembre los tres quedan sin contrato vigente: no pueden entrar a la obra, y si entran, trabajan sin contrato."
      : "Desde el 25 de diciembre los tres quedan sin contrato vigente en tu obra. Si siguen entrando, trabajan sin contrato.",
  pasos: [
    { cuando: dia("2026-12-19"), texto: "Revisé los plazos de todos los contratos contra el contrato marco." },
    { cuando: dia("2026-12-19"), texto: "Redacté los tres anexos que extienden el plazo hasta el término de la faena." },
    ...(paraQuien === "constructora" ? [{ cuando: dia("2026-12-19"), texto: "Le avisé a Pinturas Soto y le dejé los anexos para enviar a firma." }] : []),
  ],
  propuesta:
    paraQuien === "contratista"
      ? { texto: "Enviar los tres anexos a firma hoy, para que estén firmados antes del 24.", decide: true, aprobar: "Enviar los 3 anexos a firma" }
      : null,
  siNoRespondes:
    paraQuien === "contratista"
      ? "Te lo recuerdo el lunes 21. El 23 le aviso a la constructora que los tres quedan sin contrato."
      : "Si Pinturas Soto no los envía a firma, le recuerdo el lunes 21 y el 23 te lo traigo de vuelta.",
  documentos: [
    { id: "anexo-rosa", nombre: "Anexo de Rosa Cárdenas", texto: anexoDeProrroga("Rosa Cárdenas Vidal", "16.542.873-0") },
    { id: "anexo-pablo", nombre: "Anexo de Pablo Henríquez", texto: anexoDeProrroga("Pablo Henríquez Tapia", "17.893.254-3") },
    { id: "anexo-nelson", nombre: "Anexo de Nelson Aravena", texto: anexoDeProrroga("Nelson Aravena Pinto", "14.298.376-1") },
  ],
});

const sinFirma = (paraQuien: "contratista" | "constructora"): Caso => ({
  id: "contrato-sin-firma",
  titulo: "Sergio Valdés no puede entrar: su contrato no tiene su firma",
  detalle: "El contrato calza con el contrato marco, pero está firmado solo por Pinturas Soto. Falta la firma del trabajador.",
  tono: "mal",
  sello: "No puede entrar",
  consecuencia:
    paraQuien === "contratista"
      ? "Sergio no entra a la obra mientras el contrato no esté firmado por los dos. Ya van tres avisos: lo que sigue es una amonestación escrita."
      : "Sergio no tiene el ingreso aprobado. El contrato marco permite amonestar por escrito al contratista que no responde.",
  pasos: [
    { cuando: dia("2026-11-05"), texto: "Le pedí a Pinturas Soto el contrato firmado por los dos." },
    { cuando: dia("2026-11-12"), texto: "No respondió. Le recordé." },
    { cuando: dia("2026-11-19"), texto: "Tercer aviso. Lo escalé al administrador de obra." },
  ],
  propuesta:
    paraQuien === "contratista"
      ? { texto: "Subir el contrato de Sergio firmado por los dos. Con eso vuelvo a revisar su carpeta.", decide: true, aprobar: "Subir el contrato firmado" }
      : { texto: "Amonestar por escrito a Pinturas Soto, como dice la cláusula undécima del contrato marco.", decide: true, aprobar: "Aprobar la amonestación" },
  siNoRespondes:
    paraQuien === "contratista"
      ? "La constructora decide si te amonesta por escrito. Yo no aplico ninguna sanción."
      : "No aplico nada solo. La propuesta queda esperando y te la recuerdo en la próxima revisión de la obra.",
  documentos: [],
});

const listoParaEntrar: Caso = {
  id: "listo-para-entrar",
  titulo: "Diego Contreras tiene sus documentos revisados y sin observaciones",
  detalle: "Su contrato calza con el contrato marco, está firmado por los dos y los tres papeles de ingreso están firmados.",
  tono: "bien",
  sello: "Listo para aprobar",
  consecuencia: "Mientras no apruebes su ingreso, Diego no puede entrar a la obra.",
  pasos: [
    { cuando: dia("2026-12-18"), texto: "Leí su contrato y sus tres papeles de ingreso." },
    { cuando: dia("2026-12-18"), texto: "Crucé función, lugar, fechas y firmas contra el contrato marco. No encontré nada que corregir." },
  ],
  propuesta: { texto: "Aprobar el ingreso de Diego Contreras a Edificio Torre B.", decide: true, aprobar: "Aprobar el ingreso" },
  siNoRespondes: "Te lo recuerdo mañana a las 9:00. El ingreso lo aprueba una persona, no yo.",
  documentos: [],
  reglaAplicada: "en esta obra «maestro pintor» cubre la faena de pintura.",
};

const trasladoListo: Caso = {
  id: "anexo-de-traslado",
  titulo: "Mario Rojas no puede entrar: su contrato dice otra obra",
  detalle: "El contrato dice que el lugar de trabajo es Condominio Los Aromos y no hay anexo de traslado a Edificio Torre B.",
  tono: "mal",
  sello: "No puede entrar",
  consecuencia: "Mario no entra a la obra hasta que haya un anexo de traslado firmado por él y por ti.",
  pasos: [
    { cuando: dia("2026-11-05"), texto: "Leí su contrato y encontré que el lugar de trabajo es otra obra." },
    { cuando: dia("2026-11-05"), texto: "Te avisé qué falta y cómo se corrige." },
  ],
  propuesta: null,
  siNoRespondes: "Cuando subas el anexo firmado, reviso su carpeta de nuevo y le aviso a la constructora.",
  documentos: [],
};

export function casosDeEjemplo(paraQuien: "contratista" | "constructora"): Caso[] {
  return paraQuien === "contratista"
    ? [vencenTres("contratista"), sinFirma("contratista"), trasladoListo]
    : [sinFirma("constructora"), listoParaEntrar, vencenTres("constructora")];
}
