import "dotenv/config";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { db } from "@/lib/db";
import { codigoDePapel as codigoDelPapel } from "@/lib/documentos";
import { citaExiste, estadoSegun, formatearRut } from "@/lib/reglas";
import { codigoDeEnlace as enlace } from "@/lib/sesion/firma";
import { cargarAmonestacion } from "./amonestacion";
import { cargarNomina } from "./carpeta";
import { completarAnexo } from "./anexo";
import { completarCierre } from "./cierre";
import { cargarPortero } from "./porteria";
import { cargarAromos } from "./aromos";
import { cargarCotizacionesPendientes, cargarPorVencer } from "./casos";
import { HORARIO_DE_LA_OBRA } from "./horario";
import { PRECIO_DEL_CONTRATO } from "./precio";
import { cargarNoviembre } from "./noviembre";
import {
  Estado,
  FichaContratoMarco,
  FichaTrabajador,
  Hallazgo,
  type CampoDeMarco,
  type CampoDeTrabajador,
  type Evidencia,
} from "@/lib/tipos";

// Deja la base en el estado inicial de la demo. BORRA todo lo que haya y vuelve a cargar.
//
// Todos los datos son inventados. La historia sale de los archivos del área obra:
// contenido/obra/contrato-marco.md y los casos de examen/casos/. Como el agente todavía
// no corre de punta a punta, el veredicto de cada caso es el «esperado» de su archivo y
// la lectura de cada documento se arma aquí con el mismo formato que devuelve el lector.

const RAIZ = process.cwd();
const leerArchivo = (ruta: string) => readFileSync(path.join(RAIZ, ruta), "utf8");

// ───────── Texto ─────────

/** Deja cada párrafo en una línea y sin marcas de negrita, para poder citarlo. */
function limpiar(markdown: string): string {
  return markdown
    .trim()
    .split(/\n\s*\n/)
    .map((parrafo) => parrafo.replace(/\s*\n\s*/g, " ").replace(/\*\*/g, "").trim())
    .join("\n\n");
}

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];
const FECHA = String.raw`(\d{1,2}) de (${MESES.join("|")}) de (\d{4})`;

/** «6 de noviembre de 2026» → «2026-11-06». */
function aIso(dia: string, mes: string, anio: string): string {
  const numero = String(MESES.indexOf(mes) + 1).padStart(2, "0");
  return `${anio}-${numero}-${dia.padStart(2, "0")}`;
}

function buscarFecha(texto: string, antes: string): { iso: string; texto: string } | null {
  const hallada = new RegExp(`${antes}${FECHA}`).exec(texto);
  if (!hallada) return null;
  const [, dia, mes, anio] = hallada;
  return { iso: aIso(dia!, mes!, anio!), texto: hallada[0] };
}

const enMayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

function rut(texto: string): string {
  const formateado = formatearRut(texto);
  if (!formateado) throw new Error(`RUT inválido en los datos de la demo: ${texto}`);
  return formateado;
}

// ───────── Lectura de un documento de trabajador ─────────

const PAGINA = 1;

function leerDocumento(titulo: string, crudo: string, rutTrabajador: string): FichaTrabajador {
  const texto = limpiar(crudo);
  const parrafos = texto.split("\n\n");
  const clausula = (nombre: string) => parrafos.find((p) => new RegExp(`^\\S+: ${nombre}`).test(p));

  const datos: FichaTrabajador["datos"] = [];
  const dato = (campo: CampoDeTrabajador, valor: string, cita: string) => {
    if (!citaExiste(texto, cita)) throw new Error(`La cita no está en «${titulo}»: ${cita}`);
    datos.push({ campo, valor: valor.trim(), pagina: PAGINA, texto: cita });
  };

  const empleador = /([A-ZÁÉÍÓÚÑ][^,;]*?), RUT ([\d.]+-[\dkK])/.exec(texto);
  if (empleador) {
    dato("empleador_nombre", empleador[1]!, empleador[0]);
    dato("empleador_rut", empleador[2]!, empleador[0]);
  }
  for (const persona of texto.matchAll(/([A-ZÁÉÍÓÚÑ][^,;]*?), cédula de identidad ([\d.]+-[\dkK])/g)) {
    if (formatearRut(persona[2]!) !== rutTrabajador) continue;
    dato("trabajador_nombre", persona[1]!, persona[0]);
    dato("trabajador_rut", persona[2]!, persona[0]);
    break;
  }

  const fechaDocumento = buscarFecha(texto, "En Santiago, a ");
  if (fechaDocumento) dato("fecha_documento", fechaDocumento.iso, fechaDocumento.texto);

  const funcion = clausula("Función");
  const oficio = /como \*\*(.+?)\*\*/.exec(crudo)?.[1] ?? /función de ([^.]+)\./.exec(funcion ?? "")?.[1];
  if (funcion && oficio) dato("funcion", oficio, funcion);

  const lugar = clausula("Lugar de trabajo");
  const obra = /en la obra (.+?)\.$/.exec(lugar ?? "")?.[1];
  // Si no viene un nombre propio («la obra que el Empleador le indique»), se deja la frase entera.
  if (lugar && obra) dato("lugar", /^\p{Lu}/u.test(obra) ? obra : `la obra ${obra}`, lugar);

  const sueldo = /sueldo base mensual de \$(\d{1,3}(?:\.\d{3})*)/.exec(texto);
  if (sueldo) dato("remuneracion", sueldo[1]!.replaceAll(".", ""), sueldo[0]);

  const duracion = clausula("Duración");
  const inicio = buscarFecha(duracion ?? "", "comienza el ") ?? buscarFecha(lugar ?? "", "Desde el ");
  if (inicio) dato("fecha_inicio", inicio.iso, inicio.texto);
  if (duracion) {
    const termino = buscarFecha(duracion, "(?:termina el|hasta el) ");
    if (termino) dato("fecha_termino", termino.iso, termino.texto);
    const plazo = duracion.replace(/^\S+: [^.]+\. /, "").replace(/^El contrato comienza el .+? y /, "");
    dato("plazo", plazo.replace(/\.$/, ""), duracion);
  }

  const firmas = [...texto.matchAll(/Firma del (Empleador|Trabajador): \[(firmado|sin firma)\]/g)].map(
    (firma) => ({
      quien: firma[1] === "Empleador" ? ("empleador" as const) : ("trabajador" as const),
      presente: firma[2] === "firmado",
      pagina: PAGINA,
    }),
  );

  const tipo = /^anexo/i.test(titulo) ? "anexo" : "contrato_trabajo";
  return FichaTrabajador.parse({ tipo, titulo, datos, firmas, ilegibles: [] });
}

// ───────── Los casos de examen/casos/ ─────────

type Papel = { nombre: string; firmado: boolean };

type Caso = {
  numero: string;
  esperado: Estado;
  motivo: string;
  arreglo: string | null;
  nombre: string;
  rut: string;
  papeles: Papel[];
  documentos: { titulo: string; crudo: string }[];
};

function leerCaso(archivo: string): Caso {
  const texto = leerArchivo(path.join("examen/casos", archivo));
  const esperado = Estado.parse(/^esperado: (\S+)/m.exec(texto)?.[1]);
  const motivo = /^motivo: (.+)$/m.exec(texto)?.[1];
  const trabajador = /^Trabajador: (.+?), RUT ([\d.]+-[\dkK])\./m.exec(texto);
  if (!motivo || !trabajador) throw new Error(`No se pudo leer ${archivo}: falta el motivo o el trabajador.`);

  const papeles = [...texto.matchAll(/^- (.+?): (firmado.*|\*\*falta\*\*)$/gm)].map((linea) => ({
    nombre: linea[1]!.replace(/ \(.+\)$/, ""),
    firmado: linea[2]!.startsWith("firmado"),
  }));
  const documentos = texto
    .slice(texto.indexOf("## Documentos"))
    .split(/^### /m)
    .slice(1)
    .map((seccion) => {
      const corte = seccion.indexOf("\n");
      return { titulo: seccion.slice(0, corte).trim(), crudo: seccion.slice(corte) };
    });
  if (documentos.length === 0) throw new Error(`${archivo} no trae documentos.`);

  return {
    numero: archivo.slice(0, 2),
    esperado,
    motivo,
    arreglo: /Arreglo esperado: (.+?)\.(?: |$)/m.exec(texto)?.[1] ?? null,
    nombre: trabajador[1]!,
    rut: rut(trabajador[2]!),
    papeles,
    documentos,
  };
}

// Qué hallazgo deja cada caso que no es apto. La descripción y el arreglo salen del archivo.
// El caso 03 no tiene todavía una regla fija: su nombre es provisorio hasta que legal la escriba.
type Receta = {
  regla: string;
  origen: Hallazgo["origen"];
  arreglo: NonNullable<Hallazgo["arreglo"]>["tipo"];
  evidencia: { citar: CampoDeTrabajador[] } | { falta: "firma_trabajador" | "papel" };
};

const RECETAS: Record<string, Receta> = {
  "03": { regla: "sueldo_minimo", origen: "modelo", arreglo: "anexo", evidencia: { citar: ["remuneracion"] } },
  "05": { regla: "lugar_es_la_obra", origen: "modelo", arreglo: "anexo", evidencia: { citar: ["plazo", "lugar"] } },
  "07": { regla: "legajo_completo", origen: "codigo", arreglo: "pedir_documento", evidencia: { falta: "papel" } },
  "08": { regla: "funcion_cubre_faena", origen: "modelo", arreglo: "anexo", evidencia: { citar: ["funcion"] } },
  "09": { regla: "lugar_es_la_obra", origen: "codigo", arreglo: "anexo", evidencia: { citar: ["lugar"] } },
  "10": { regla: "firmas_presentes", origen: "codigo", arreglo: "pedir_firma", evidencia: { falta: "firma_trabajador" } },
};

function codigoDePapel(nombre: string): string {
  const codigo = codigoDelPapel(nombre);
  if (!codigo) throw new Error(`Papel del legajo que lib/reglas no conoce: ${nombre}`);
  return codigo;
}

// ───────── El contrato marco ─────────

const RUTA_MARCO = "contenido/obra/contrato-marco.md";

function leerMarco(texto: string): FichaContratoMarco {
  const comprobar = (cita: string) => {
    if (!citaExiste(texto, cita)) throw new Error(`La cita no está en ${RUTA_MARCO}: ${cita}`);
    return { pagina: PAGINA, texto: cita };
  };
  const dato = (campo: CampoDeMarco, valor: string, cita: string) => ({ campo, valor, ...comprobar(cita) });
  const condicion = (resumen: string, cita: string) => ({ resumen, ...comprobar(cita) });

  const mandante = "Constructora Andes SpA, RUT 76.412.835-4";
  const contratista = "Pinturas Soto Limitada, RUT 77.153.294-2";
  const obra =
    "El Mandante construye la obra Edificio Torre B, ubicada en Avenida Los Canelos 1450, comuna de La Florida, Santiago";
  const plazo = "La faena comienza el 2 de noviembre de 2026 y termina el 30 de abril de 2027.";

  return FichaContratoMarco.parse({
    tipo: "contrato_marco",
    titulo: "Contrato de subcontratación de obra",
    datos: [
      dato("mandante_nombre", "Constructora Andes SpA", mandante),
      dato("mandante_rut", "76.412.835-4", mandante),
      dato("contratista_nombre", "Pinturas Soto Limitada", contratista),
      dato("contratista_rut", "77.153.294-2", contratista),
      dato("obra", "Edificio Torre B", obra),
      dato("direccion_obra", "Avenida Los Canelos 1450, comuna de La Florida, Santiago", obra),
      dato(
        "faena",
        "pintura interior y exterior",
        "El Mandante encarga al Contratista la faena de pintura interior y exterior de la Obra",
      ),
      dato("fecha_inicio", "2026-11-02", plazo),
      dato("fecha_termino", "2027-04-30", plazo),
      dato(HORARIO_DE_LA_OBRA.campo, HORARIO_DE_LA_OBRA.valor, HORARIO_DE_LA_OBRA.texto),
      dato(PRECIO_DEL_CONTRATO.campo, PRECIO_DEL_CONTRATO.valor, PRECIO_DEL_CONTRATO.texto),
      dato("condiciones_pago", "estados de pago mensuales", "El precio se paga por estados de pago mensuales"),
    ],
    condiciones: [
      condicion(
        "Nadie entra a la obra sin contrato de trabajo escrito y firmado",
        "Nadie entra a la Obra sin contrato de trabajo escrito y firmado.",
      ),
      condicion(
        "El contrato o un anexo debe decir que el lugar de trabajo es Edificio Torre B",
        "que el lugar de trabajo es la Obra Edificio Torre B",
      ),
      condicion(
        "La función debe corresponder a la faena de pintura",
        "una función que corresponda a la faena de pintura",
      ),
      condicion(
        "El inicio y la duración deben quedar dentro del plazo del contrato marco",
        "una fecha de inicio y una duración que queden dentro del plazo de este contrato",
      ),
      condicion(
        "Antes del primer día se entregan el contrato, el derecho a saber, la entrega de EPP y el reglamento interno",
        "Antes del primer día de trabajo de cada persona, el Contratista entrega al Mandante",
      ),
      condicion(
        "El ingreso lo aprueba el administrativo de obra",
        "El ingreso de cada trabajador lo aprueba el administrativo de obra del Mandante.",
      ),
      condicion(
        "Quien viene de otra obra necesita un anexo de traslado firmado",
        "Si un trabajador viene de otra obra del Contratista, se exige un anexo de traslado a esta Obra, firmado por el trabajador y el Contratista.",
      ),
      condicion(
        "El contratista declara la ficha del día antes de las 10:00",
        "El Contratista declara cada día, antes de las 10:00, qué trabajadores asistieron y en qué faena trabajó cada uno.",
      ),
      condicion(
        "Nadie del contratista sigue en la obra después del término del contrato marco",
        "Ningún trabajador del Contratista puede permanecer en la Obra después de la fecha de término vigente.",
      ),
    ],
    firmas: [
      { quien: "mandante", presente: true, pagina: PAGINA },
      { quien: "contratista", presente: true, pagina: PAGINA },
    ],
    ilegibles: [],
  });
}

// ───────── Carga ─────────

const dia = (iso: string) => new Date(`${iso}T00:00:00Z`);
const momento = (iso: string) => new Date(`${iso}-03:00`);

async function vaciar() {
  const url = new URL(process.env["DATABASE_URL"] ?? "");
  const esLocal = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
  if (!esLocal && !process.argv.includes("--borrar-todo")) {
    throw new Error(
      `La base está en ${url.hostname}, no en este computador. Este comando borra todo antes de cargar: ` +
        "si de verdad quieres eso, corre `pnpm db:seed --borrar-todo`.",
    );
  }
  // Los enlaces de los trabajadores salen de SESSION_SECRET: con el valor de desarrollo,
  // que está en el repositorio, cualquiera podría calcularlos.
  if (!esLocal && !process.env["SESSION_SECRET"]) {
    throw new Error("Falta SESSION_SECRET. Para cargar una base que no es local hay que definirla.");
  }
  const tablas = await db.$queryRaw<{ tablename: string }[]>`
    select tablename from pg_tables where schemaname = 'public'`;
  if (tablas.length === 0) throw new Error("La base no tiene tablas. Corre antes `pnpm db:push`.");
  const nombres = tablas.map((tabla) => `"${tabla.tablename}"`).join(", ");
  await db.$executeRawUnsafe(`truncate table ${nombres} cascade`);
}

// Quiénes ya entraron a la obra: los habilitados de contenido/obra/situaciones/.
const INGRESO_APROBADO = new Set(["01", "02", "04"]);

async function cargar() {
  // Empresas, obra y usuarios de prueba: uno por rol, más un segundo contratista para
  // poder comprobar que un contratista nunca ve lo de otro.
  await db.empresa.createMany({
    data: [
      { id: "andes", tipo: "mandante", rut: rut("76.412.835-4"), razonSocial: "Constructora Andes SpA" },
      { id: "soto", tipo: "contratista", rut: rut("77.153.294-2"), razonSocial: "Pinturas Soto Limitada" },
      { id: "maipo", tipo: "contratista", rut: rut("77.264.518-K"), razonSocial: "Enfierradura Maipo Limitada" },
    ],
  });
  await db.obra.create({
    data: {
      id: "torre-b",
      mandanteId: "andes",
      nombre: "Edificio Torre B",
      direccion: "Avenida Los Canelos 1450, comuna de La Florida, Santiago",
    },
  });
  const torreB = { connect: { id: "torre-b" } };
  await db.usuario.create({
    data: {
      id: "administrador",
      empresaId: "andes",
      rol: "administrador_obra",
      nombre: "Rodrigo Ibáñez Morales",
      email: "rodrigo.ibanez@constructoraandes.example",
      obras: torreB,
    },
  });
  await db.usuario.create({
    data: {
      id: "administrativo",
      empresaId: "andes",
      rol: "administrativo_obra",
      nombre: "Marcela Pizarro Núñez",
      email: "marcela.pizarro@constructoraandes.example",
      obras: torreB,
    },
  });
  await db.usuario.createMany({
    data: [
      {
        id: "contratista",
        empresaId: "soto",
        rol: "contratista",
        nombre: "Luis Soto Bravo",
        email: "luis.soto@pinturassoto.example",
      },
      {
        id: "contratista-maipo",
        empresaId: "maipo",
        rol: "contratista",
        nombre: "Andrés Molina Rivas",
        email: "andres.molina@enfierraduramaipo.example",
      },
    ],
  });

  // El contrato marco de pintura, leído y confirmado por las dos partes.
  const textoMarco = limpiar(leerArchivo(RUTA_MARCO));
  const fichaMarco = leerMarco(textoMarco);
  await db.contratoMarco.create({
    data: {
      id: "marco-pintura",
      obraId: "torre-b",
      contratistaId: "soto",
      faena: "pintura interior y exterior",
      fechaInicio: dia("2026-11-02"),
      fechaTermino: dia("2027-04-30"),
      reglas: fichaMarco,
      reglasConfirmadasPorMandanteEn: momento("2026-10-27T10:15:00"),
      reglasConfirmadasPorContratistaEn: momento("2026-10-27T16:40:00"),
    },
  });
  await db.documento.create({
    data: {
      id: "marco-pintura-contrato",
      obraId: "torre-b",
      contratoMarcoId: "marco-pintura",
      tipo: "contrato_marco",
      nombre: "Contrato TB-014/2026 · Partida de pintura",
      mime: "text/markdown",
      texto: textoMarco,
      lectura: fichaMarco,
      leidoEn: momento("2026-10-27T09:30:00"),
      creadoEn: momento("2026-10-27T09:25:00"),
      subidoPorId: "administrador",
    },
  });

  // Un segundo contrato marco, recién creado: sin leer, sin confirmar y con gente sin revisar.
  await db.contratoMarco.create({ data: { id: "marco-enfierradura", obraId: "torre-b", contratistaId: "maipo" } });
  for (const [id, nombre, suRut] of [
    ["maipo-1", "Óscar Vergara Leiva", "17.452.936-1"],
    ["maipo-2", "Fabián Cortés Ulloa", "18.765.203-0"],
  ] as const) {
    await db.trabajador.create({
      data: {
        id,
        contratistaId: "maipo",
        nombre,
        rut: rut(suRut),
        enlace: enlace(id),
        asignaciones: { create: { id: `asignacion-${id}`, contratoMarcoId: "marco-enfierradura" } },
      },
    });
  }

  // Los diez casos del examen: trabajador, asignación, documentos, veredicto y hallazgos.
  const archivos = readdirSync(path.join(RAIZ, "examen/casos")).filter((nombre) => /^\d\d-.+\.md$/.test(nombre));
  const casos = archivos.sort().map(leerCaso);
  for (const caso of casos) {
    const trabajadorId = `caso-${caso.numero}`;
    const asignacionId = `asignacion-${caso.numero}`;
    const leidos = caso.documentos.map((documento, indice) => ({
      id: `${trabajadorId}-documento-${indice + 1}`,
      titulo: documento.titulo,
      texto: limpiar(documento.crudo),
      ficha: leerDocumento(documento.titulo, documento.crudo, caso.rut),
    }));
    const contrato = leidos[0]!;
    const leido = (campo: CampoDeTrabajador) => {
      // Lo que dice un anexo manda sobre el contrato original.
      for (const documento of [...leidos].reverse()) {
        const hallado = documento.ficha.datos.find((d) => d.campo === campo);
        if (hallado) return { documentoId: documento.id, ...hallado };
      }
      return null;
    };
    const jornada = /La jornada será de (.+?)\.$/m.exec(contrato.texto)?.[1] ?? null;

    await db.trabajador.create({
      data: {
        id: trabajadorId,
        contratistaId: "soto",
        nombre: caso.nombre,
        rut: caso.rut,
        telefono: `+56 9 0000 00${caso.numero}`,
        enlace: enlace(trabajadorId),
      },
    });
    const aprobado = INGRESO_APROBADO.has(caso.numero);
    await db.asignacion.create({
      data: {
        id: asignacionId,
        trabajadorId,
        contratoMarcoId: "marco-pintura",
        funcion: leido("funcion")?.valor ?? null,
        sueldo: Number(leido("remuneracion")?.valor) || null,
        jornada,
        veredicto: caso.esperado,
        veredictoRazon: caso.motivo,
        veredictoEn: momento("2026-11-05T09:00:00"),
        ingreso: aprobado ? "aprobado" : "pendiente",
        ingresoDecididoEn: aprobado ? momento("2026-11-05T11:20:00") : null,
      },
    });

    await db.documento.createMany({
      data: [
        ...leidos.map((documento) => ({
          id: documento.id,
          obraId: "torre-b",
          asignacionId,
          tipo: documento.ficha.tipo === "anexo" ? ("anexo" as const) : ("contrato_trabajo" as const),
          nombre: documento.titulo,
          mime: "text/markdown",
          texto: documento.texto,
          lectura: documento.ficha,
          leidoEn: momento("2026-11-05T08:55:00"),
          creadoEn: momento("2026-11-05T08:50:00"),
          subidoPorId: "contratista",
        })),
        ...caso.papeles
          .filter((papel) => papel.firmado)
          .map((papel) => ({
            id: `${trabajadorId}-${codigoDePapel(papel.nombre)}`,
            obraId: "torre-b",
            asignacionId,
            tipo: "papel_legajo" as const,
            papel: codigoDePapel(papel.nombre),
            nombre: papel.nombre,
            creadoEn: momento("2026-11-05T08:50:00"),
            subidoPorId: "contratista",
          })),
      ],
    });

    const receta = RECETAS[caso.numero];
    if ((caso.esperado === "apto") !== (receta === undefined)) {
      throw new Error(`El caso ${caso.numero} cambió de veredicto: revisa RECETAS en prisma/seed.ts.`);
    }
    if (receta) {
      let evidencias: Evidencia[];
      if ("citar" in receta.evidencia) {
        evidencias = receta.evidencia.citar.map((campo) => {
          const hallado = leido(campo);
          if (!hallado) throw new Error(`El caso ${caso.numero} no trae «${campo}» para citar.`);
          return { clase: "cita", documentoId: hallado.documentoId, pagina: hallado.pagina, texto: hallado.texto };
        });
      } else if (receta.evidencia.falta === "papel") {
        evidencias = caso.papeles
          .filter((papel) => !papel.firmado)
          .map((papel) => ({ clase: "ausencia", documentoId: null, falta: papel.nombre }));
      } else {
        evidencias = [{ clase: "ausencia", documentoId: contrato.id, falta: "Firma del trabajador" }];
      }
      const hallazgo = Hallazgo.parse({
        origen: receta.origen,
        regla: receta.regla,
        gravedad: caso.esperado,
        descripcion: caso.motivo,
        arreglo: { tipo: receta.arreglo, resumen: enMayuscula(caso.arreglo ?? caso.motivo), documentoId: null },
        evidencias,
      });
      if (estadoSegun([hallazgo]) !== caso.esperado) {
        throw new Error(`El hallazgo del caso ${caso.numero} no da el veredicto esperado.`);
      }
      await db.hallazgo.create({
        data: {
          id: `hallazgo-${caso.numero}`,
          obraId: "torre-b",
          contratoMarcoId: "marco-pintura",
          asignacionId,
          cruce: "papel_papel",
          regla: hallazgo.regla,
          gravedad: hallazgo.gravedad,
          descripcion: hallazgo.descripcion,
          origen: hallazgo.origen,
          evidencias: hallazgo.evidencias,
          arregloTipo: hallazgo.arreglo?.tipo,
          arregloResumen: hallazgo.arreglo?.resumen,
        },
      });
    }

    // Con veredicto apto, el agente propone el ingreso y decide el administrativo de obra.
    if (caso.esperado === "apto") {
      await db.propuesta.create({
        data: {
          id: `ingreso-${caso.numero}`,
          tipo: "ingreso",
          estado: aprobado ? "aprobada" : "pendiente",
          obraId: "torre-b",
          contratoMarcoId: "marco-pintura",
          asignacionId,
          fundamento: caso.motivo,
          decididaPorId: aprobado ? "administrativo" : null,
          decididaEn: aprobado ? momento("2026-11-05T11:20:00") : null,
        },
      });
      if (aprobado) {
        await db.bitacora.create({
          data: {
            obraId: "torre-b",
            actor: "persona",
            usuarioId: "administrativo",
            accion: "aprobar_ingreso",
            contratoMarcoId: "marco-pintura",
            asignacionId,
            creadaEn: momento("2026-11-05T11:20:00"),
          },
        });
      }
    }
  }

  // Un trabajador nuevo, recién invitado por enlace: todavía no manda su solicitud.
  await db.trabajador.create({
    data: {
      id: "invitado",
      contratistaId: "soto",
      nombre: "Ignacio Parra Leiva",
      telefono: "+56 9 0000 0011",
      enlace: enlace("invitado"),
      asignaciones: {
        create: { id: "asignacion-invitado", contratoMarcoId: "marco-pintura", solicitud: { create: {} } },
      },
    },
  });

  await cargarNoviembre(db);
  await cargarAmonestacion(db);
  await completarAnexo(db);
  await completarCierre(db);
  await cargarPorVencer(db);
  await cargarCotizacionesPendientes(db);
  await cargarNomina(db);
  await cargarPortero(db);
  await cargarAromos(db);

  return casos;
}

async function main() {
  await vaciar();
  const casos = await cargar();

  const cuenta = (estado: Estado) => casos.filter((caso) => caso.esperado === estado).length;
  console.log("Datos de la demo cargados: Constructora Andes, Edificio Torre B, Pinturas Soto.");
  console.log(
    `  ${casos.length} casos del examen: ${cuenta("apto")} aptos, ${cuenta("observado")} observados, ${cuenta("no_apto")} no aptos.`,
  );
  console.log(`  Ingreso aprobado: ${INGRESO_APROBADO.size}. Por aprobar: ${cuenta("apto") - INGRESO_APROBADO.size}.`);
  console.log("  Asistencia de noviembre de 2026 cargada: Jorge Muñoz 21 días, Carlos Fuentes 16, Hernán Poblete 11.");
  console.log("  Una amonestación a Pinturas Soto espera la decisión del administrador de obra.");
  console.log("  Para el parte de la mañana: tres pintores con contrato que vence en cinco días y Hernán Poblete sin cotizar noviembre.");
  console.log("  Usuarios de prueba:");
  for (const usuario of await db.usuario.findMany({ orderBy: { creadoEn: "asc" } })) {
    console.log(`    ${usuario.rol.padEnd(20)} ${usuario.email}`);
  }
  console.log("  Enlace personal de dos trabajadores:");
  for (const id of ["caso-01", "invitado"]) {
    const trabajador = await db.trabajador.findUniqueOrThrow({ where: { id } });
    console.log(`    ${trabajador.nombre.padEnd(22)} /t/${trabajador.enlace}`);
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
