// Simulado: una carpeta inventada, para mostrar la pantalla mientras el agente no lee todavía
// los archivos que se sueltan. Personas, RUT y archivos son de ejemplo.

export type Veredicto = "apto" | "observado" | "no_apto";

export type TrabajadorLeido = {
  id: string;
  nombre: string;
  rut: string;
  /** Si ya estaba entre la gente del contratista o apareció recién en los archivos. */
  enLista: boolean;
  veredicto: Veredicto;
  /** Dos líneas: cómo quedó y qué hace falta. */
  resumen: [string, string];
  faltan: string[];
  /** Su ficha en la plataforma, si la persona de ejemplo también está en la obra de la demo. */
  ficha?: string;
};

export type ArchivoLeido = {
  nombre: string;
  /** Qué papel es, como lo nombra el legajo. */
  papel: string;
  /** Lo que el agente dice al terminar de leerlo. */
  leido: string;
  /** De quién es, o null si no supo. */
  de: string | null;
  /** Lo que tiene mal el papel, si algo. */
  problema?: string;
  /** Por qué no supo de quién es. */
  duda?: string;
};

export const TRABAJADORES: TrabajadorLeido[] = [
  {
    id: "raul",
    nombre: "Raúl Vera Fuentes",
    rut: "15.204.318-K",
    enLista: true,
    veredicto: "apto",
    resumen: [
      "Su contrato calza con el contrato marco: pintor, Edificio Torre B, hasta el 30 de abril de 2027.",
      "Tiene los tres papeles de ingreso, firmados.",
    ],
    faltan: [],
  },
  {
    id: "carla",
    nombre: "Carla Mella Sandoval",
    rut: "16.873.942-7",
    enLista: true,
    veredicto: "observado",
    resumen: ["Le faltan dos papeles de ingreso.", "Su contrato está en orden: con esos papeles queda apta."],
    faltan: ["Entrega de elementos de protección personal", "Entrega del reglamento interno"],
  },
  {
    id: "mario",
    nombre: "Mario Rojas Catalán",
    rut: "19.457.632-3",
    enLista: true,
    veredicto: "no_apto",
    resumen: ["Su contrato es de otra obra: Condominio Los Aromos.", "Necesita un anexo de traslado a Torre B. Ya lo dejé escrito en su ficha."],
    faltan: [],
    ficha: "/legajo/asignacion-09",
  },
  {
    id: "elena",
    nombre: "Elena Tapia Rojas",
    rut: "18.230.577-4",
    enLista: true,
    veredicto: "observado",
    resumen: [
      "Su examen de altura física venció el 30 de noviembre.",
      "Su contrato dice pintura de fachada, así que lo necesita al día. Lo demás está en orden.",
    ],
    faltan: [],
  },
  {
    id: "bruno",
    nombre: "Bruno Salas Vergara",
    rut: "19.045.812-1",
    enLista: false,
    veredicto: "observado",
    resumen: ["Le faltan dos papeles de ingreso.", "Encontré su contrato y un papel de ingreso, pero no estaba en tu lista."],
    faltan: ["Entrega de elementos de protección personal", "Entrega del reglamento interno"],
  },
];

export const ARCHIVOS: ArchivoLeido[] = [
  { nombre: "scan_0042.pdf", papel: "Contrato de trabajo", leido: "es el contrato de Raúl Vera", de: "raul" },
  { nombre: "scan_0043.pdf", papel: "Derecho a saber", leido: "es el derecho a saber de Raúl Vera", de: "raul" },
  { nombre: "IMG_2210.jpg", papel: "Entrega de elementos de protección personal", leido: "es la entrega de protección personal de Raúl Vera", de: "raul" },
  { nombre: "scan_0044.pdf", papel: "Entrega del reglamento interno", leido: "es el reglamento interno firmado por Raúl Vera", de: "raul" },
  { nombre: "contrato_mella.pdf", papel: "Contrato de trabajo", leido: "es el contrato de Carla Mella", de: "carla" },
  { nombre: "scan_0047.pdf", papel: "Derecho a saber", leido: "es el derecho a saber de Carla Mella", de: "carla" },
  {
    nombre: "scan_0051.pdf",
    papel: "Contrato de trabajo",
    leido: "es el contrato de Mario Rojas; dice que trabaja en otra obra",
    de: "mario",
    problema: "Es de Condominio Los Aromos, no de Torre B",
  },
  { nombre: "scan_0052.pdf", papel: "Derecho a saber", leido: "es el derecho a saber de Mario Rojas", de: "mario" },
  { nombre: "scan_0053.pdf", papel: "Entrega de elementos de protección personal", leido: "es la entrega de protección personal de Mario Rojas", de: "mario" },
  { nombre: "scan_0054.pdf", papel: "Entrega del reglamento interno", leido: "es el reglamento interno firmado por Mario Rojas", de: "mario" },
  { nombre: "contrato_tapia.pdf", papel: "Contrato de trabajo", leido: "es el contrato de Elena Tapia", de: "elena" },
  { nombre: "papeles_tapia.pdf", papel: "Los tres papeles de ingreso", leido: "son los tres papeles de ingreso de Elena Tapia, en un solo archivo", de: "elena" },
  {
    nombre: "examen_altura.pdf",
    papel: "Examen de altura física",
    leido: "es el examen de altura de Elena Tapia; venció el 30 de noviembre",
    de: "elena",
    problema: "Venció el 30 de noviembre de 2026",
  },
  { nombre: "contrato_salas.pdf", papel: "Contrato de trabajo", leido: "es el contrato de Bruno Salas, que no está en tu lista", de: "bruno" },
  { nombre: "scan_0060.pdf", papel: "Derecho a saber", leido: "es el derecho a saber de Bruno Salas", de: "bruno" },
  {
    nombre: "foto_0031.jpg",
    papel: "Entrega de elementos de protección personal",
    leido: "es una entrega de protección personal, pero no se lee de quién",
    de: null,
    duda: "Es una entrega de protección personal firmada, pero la foto corta el nombre y el RUT.",
  },
  {
    nombre: "scan_0058.pdf",
    papel: "Liquidación de sueldo",
    leido: "parece una liquidación de sueldo; no es un papel de ingreso",
    de: null,
    duda: "Parece una liquidación de sueldo de octubre. No es un papel de ingreso y no trae un nombre que calce con los demás.",
  },
];
