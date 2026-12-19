import "dotenv/config";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { db as Base } from "@/lib/db";
import { formatearRut } from "@/lib/reglas";
import { codigoDeEnlace as enlace } from "@/lib/sesion/firma";

// La carpeta con la que abre la demo: los papeles de diez pintores nuevos de Pinturas Soto,
// mezclados y con nombres de archivo que no dicen nada. Todo inventado.
//
// Nueve están en la nómina del contratista, todavía sin papeles. El décimo no está: el agente
// lo encuentra en la carpeta y propone crearlo. A uno le falta un papel, uno trae el examen
// de altura vencido y sobra un archivo que no es de nadie.
//
// `pnpm demo:carpeta` escribe los archivos en docs/demo/carpeta-pinturas-soto/.

type Pintor = {
  id: string;
  nombre: string;
  rut: string;
  domicilio: string;
  oficio: string;
  sueldo: string;
  enNomina?: false;
  sin?: "reglamento";
  altura?: "vigente" | "vencido";
};

const PINTORES: Pintor[] = [
  { id: "nomina-01", nombre: "Patricio Andrés Gallardo Soto", rut: "14.872.563-2", domicilio: "Pasaje Los Aromos 412, comuna de La Florida", oficio: "maestro pintor", sueldo: "780.000", altura: "vigente" },
  { id: "nomina-02", nombre: "Marcela Ivonne Tapia Rojas", rut: "15.903.417-8", domicilio: "Calle El Roble 1650, comuna de Puente Alto", oficio: "pintora", sueldo: "690.000" },
  { id: "nomina-03", nombre: "Cristóbal Ignacio Henríquez Mora", rut: "16.250.894-6", domicilio: "Avenida Las Industrias 2301, comuna de San Joaquín", oficio: "pintor", sueldo: "690.000", sin: "reglamento" },
  { id: "nomina-04", nombre: "Yessenia Paola Cárcamo Vidal", rut: "16.781.342-9", domicilio: "Pasaje Río Claro 88, comuna de La Pintana", oficio: "empastadora", sueldo: "670.000" },
  { id: "nomina-05", nombre: "Bastián Alonso Sepúlveda Cid", rut: "17.304.958-7", domicilio: "Calle Los Copihues 903, comuna de El Bosque", oficio: "pintor", sueldo: "690.000", altura: "vencido" },
  { id: "nomina-06", nombre: "Gladys del Carmen Urrutia Pávez", rut: "17.862.031-2", domicilio: "Avenida Observatorio 1477, comuna de La Pintana", oficio: "maestra pintora", sueldo: "760.000" },
  { id: "nomina-07", nombre: "Franco Emilio Barrientos Lillo", rut: "18.439.276-3", domicilio: "Pasaje Santa Elena 56, comuna de San Ramón", oficio: "ayudante de pintor", sueldo: "620.000" },
  { id: "nomina-08", nombre: "Nicole Andrea Saavedra Bustos", rut: "18.990.145-3", domicilio: "Calle Lo Martínez 2240, comuna de El Bosque", oficio: "pintora", sueldo: "690.000" },
  { id: "nomina-09", nombre: "Williams Antonio Catalán Jara", rut: "19.327.608-3", domicilio: "Avenida México 512, comuna de Puente Alto", oficio: "empastador", sueldo: "670.000" },
  { id: "nomina-10", nombre: "Camila Belén Oyarzún Parra", rut: "19.874.520-0", domicilio: "Pasaje Las Violetas 731, comuna de La Granja", oficio: "pintora", sueldo: "690.000", enNomina: false },
];

const enNomina = PINTORES.filter((pintor) => pintor.enNomina !== false);

export async function cargarNomina(db: typeof Base) {
  for (const pintor of enNomina) {
    const rut = formatearRut(pintor.rut);
    if (!rut) throw new Error(`RUT inválido en la carpeta de la demo: ${pintor.rut}`);
    await db.trabajador.create({
      data: {
        id: pintor.id,
        contratistaId: "soto",
        nombre: pintor.nombre,
        rut,
        enlace: enlace(pintor.id),
        asignaciones: { create: { id: `asignacion-${pintor.id}`, contratoMarcoId: "marco-pintura" } },
      },
    });
  }
}

/** Agrega la nómina a una base que ya tiene la demo y no la trae. */
export async function completarNomina(db: typeof Base) {
  const [marco, yaEstan] = await Promise.all([
    db.contratoMarco.count({ where: { id: "marco-pintura" } }),
    db.trabajador.count({ where: { id: { in: enNomina.map((pintor) => pintor.id) } } }),
  ]);
  if (marco === 0 || yaEstan > 0) return false;
  await cargarNomina(db);
  return true;
}

// ───────── Los archivos ─────────

const firma = (pintor: Pintor) => `Firma del Trabajador: [firmado] ${pintor.nombre}`;
const quien = (pintor: Pintor) => `${pintor.nombre}, cédula de identidad ${pintor.rut}`;

function contrato(pintor: Pintor) {
  return `CONTRATO DE TRABAJO

En Santiago, a 16 de diciembre de 2026, entre Pinturas Soto Limitada, RUT 77.153.294-2, representada por don Luis Soto Bravo, cédula de identidad 9.874.213-1, con domicilio en Pasaje Las Tórtolas 328, comuna de Puente Alto, en adelante «el Empleador»; y ${quien(pintor)}, de nacionalidad chilena, con domicilio en ${pintor.domicilio}, en adelante «el Trabajador», se conviene el siguiente contrato de trabajo:

Primero: Función. El Trabajador se desempeñará como ${pintor.oficio}, para ejecutar la pintura de muros y cielos interiores.

Segundo: Lugar de trabajo. Los servicios se prestarán en la obra Edificio Torre B, ubicada en Avenida Los Canelos 1450, comuna de La Florida, Santiago.

Tercero: Jornada. La jornada será de lunes a jueves de 8:00 a 17:30 horas y viernes de 8:00 a 16:00 horas, con una hora de colación no imputable a la jornada.

Cuarto: Remuneración. El Empleador pagará un sueldo base mensual de $${pintor.sueldo}. La remuneración se paga por mes vencido, el último día hábil de cada mes.

Quinto: Duración. El contrato comienza el 21 de diciembre de 2026 y termina el 30 de abril de 2027.

Sexto: Ejemplares. Este contrato se firma en dos ejemplares, uno para cada parte.

Firma del Empleador: [firmado] Luis Soto Bravo, por Pinturas Soto Limitada

${firma(pintor)}
`;
}

const derechoASaber = (pintor: Pintor) => `OBLIGACIÓN DE INFORMAR LOS RIESGOS LABORALES (DERECHO A SABER)

Pinturas Soto Limitada, RUT 77.153.294-2, deja constancia de que informó a ${quien(pintor)}, los riesgos de su trabajo como ${pintor.oficio} en la obra Edificio Torre B, las medidas preventivas y los métodos de trabajo correctos: trabajo en altura sobre andamios, exposición a solventes y pinturas, caídas al mismo nivel y manejo manual de cargas.

Santiago, 16 de diciembre de 2026.

${firma(pintor)}
`;

const epp = (pintor: Pintor) => `ACTA DE ENTREGA DE ELEMENTOS DE PROTECCIÓN PERSONAL

Pinturas Soto Limitada, RUT 77.153.294-2, entrega a ${quien(pintor)}, para su trabajo en la obra Edificio Torre B: casco de seguridad, zapatos de seguridad, antiparras, guantes de nitrilo, respirador de dos vías con filtros para vapores orgánicos y arnés de cuerpo completo con dos cabos de vida.

El Trabajador declara haberlos recibido sin costo y se compromete a usarlos.

Santiago, 16 de diciembre de 2026.

${firma(pintor)}
`;

const reglamento = (pintor: Pintor) => `COMPROBANTE DE ENTREGA DEL REGLAMENTO INTERNO DE ORDEN, HIGIENE Y SEGURIDAD

${quien(pintor)}, declara haber recibido de su empleador, Pinturas Soto Limitada, RUT 77.153.294-2, un ejemplar del Reglamento Interno de Orden, Higiene y Seguridad, y se compromete a leerlo y cumplirlo.

Santiago, 16 de diciembre de 2026.

${firma(pintor)}
`;

const altura = (pintor: Pintor, vigente: boolean) => `CERTIFICADO DE EXAMEN OCUPACIONAL DE ALTURA FÍSICA

Centro Médico Laboral Cordillera (nombre inventado) certifica que ${quien(pintor)}, trabajador de Pinturas Soto Limitada, fue evaluado para trabajo en altura física y resultó SIN CONTRAINDICACIONES.

Fecha del examen: ${vigente ? "14 de diciembre de 2026" : "30 de noviembre de 2025"}.
Vigencia: hasta el ${vigente ? "14 de diciembre de 2027" : "30 de noviembre de 2026"}.

Firma y timbre del médico examinador: [firmado]
`;

const AJENO = `COTIZACIÓN N° 0418

Andamios y Moldajes Quilín Limitada (nombre inventado), RUT 76.985.412-6
Para: Pinturas Soto Limitada

Arriendo de 12 cuerpos de andamio multidireccional con plataformas y barandas, por 30 días: $1.140.000 más IVA.
Flete de ida y retiro en la comuna de La Florida: $90.000 más IVA.

Validez de la cotización: 15 días.
`;

/** Los archivos, mezclados siempre igual: el orden no dice de quién es cada uno. */
export function archivosDeLaCarpeta(): { nombre: string; texto: string }[] {
  const textos = PINTORES.flatMap((pintor) => [
    contrato(pintor),
    derechoASaber(pintor),
    epp(pintor),
    ...(pintor.sin === "reglamento" ? [] : [reglamento(pintor)]),
    ...(pintor.altura ? [altura(pintor, pintor.altura === "vigente")] : []),
  ]);
  textos.push(AJENO);
  // 17 no comparte divisores con la cantidad de archivos: recorre todos sin repetir.
  const mezclados = textos.map((_, indice) => textos[(indice * 17 + 5) % textos.length]!);
  if (new Set(mezclados).size !== textos.length) throw new Error("La mezcla de la carpeta repite archivos.");
  return mezclados.map((texto, indice) => ({ nombre: `scan_${String(indice + 1).padStart(4, "0")}.txt`, texto }));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const destino = path.join(process.cwd(), "docs/demo/carpeta-pinturas-soto");
  mkdirSync(destino, { recursive: true });
  const archivos = archivosDeLaCarpeta();
  for (const { nombre, texto } of archivos) writeFileSync(path.join(destino, nombre), texto);
  console.log(`${archivos.length} archivos escritos en docs/demo/carpeta-pinturas-soto/.`);
}
