---
tags: [legal, normas]
updated: 2026-12-19
---

> **AUDITORÍA 2026-12-19: APRUEBA CON CAMBIOS; DAT6 NO APRUEBA.** Esta ficha se lee junto con `contenido/legal/auditorias/2026-12-19-auditoria-de-fichas.md`. Donde la auditoría la corrige, vale la auditoría. Correcciones pendientes de incorporar:
> - DAT6 NO APRUEBA: rehacerla en dos columnas (régimen de hoy y vigencia desde 2027-10-15) y conciliarla con HAB4. Omite arts. 4, 9, 10 y 11 antiguos, art. 2 del Código del Trabajo y Ord. 628/2017 y 541/24.
> - Toda cita de la ley nueva debe decir "vigencia desde 2027-10-15" (Ley 21.855).
> - "El agente propone, una persona decide" sobrepromete: solo el ingreso es humano. Pedir motivo obligatorio al discrepar y medir aprobación sin cambios.
> - Los textos de bienvenida prometen más de lo implementado (borrado de certificado, "solo lo que necesita", transferencia al proveedor del modelo, registro de IP). Recortar a lo implementado.
> - Definir responsable, encargado y subencargado (contratista, plataforma y proveedor del modelo). Cargar arts. 12 y 13 antiguos. Verificar el art. 154 ter.

# Normas · Datos personales (DAT1 a DAT6)

Todo este archivo es propuesta para revisión de una persona abogada. Ninguna ficha está
confirmada. Fecha de redacción: sábado 19 de diciembre de 2026. Consultas a LeyChile: entre
las 07:10 y las 07:33 (hora de Chile, hora aproximada), 35 consultas a la API.

**Criterios aplicados a todo el archivo** (de `metodo/criterios-por-especialidad.md`):
datos personales (principal: régimen según la fecha, fuente chilena primero, minimización
por etapa, bases de licitud, quién ve qué, decisiones automatizadas, de obligación a
control, evaluación de impacto), laboral (orden público, realidad sobre papel,
responsabilidad en la cadena) y auditoría adversarial (hipótesis de error, severidad,
corrección concreta).

## Lo que cambia en todo el repo (leer primero)

1. **La Ley 21.719 NO rige hoy.** La Ley 21.855 (publicada el 23 de noviembre de 2026) movió
   su vigencia del 1 de diciembre de 2026 al **15 de octubre de 2027**. Hasta entonces rige
   el texto antiguo de la Ley 19.628. Ningún texto de la plataforma puede decir "la nueva ley
   exige" como si fuera exigible hoy.
2. **El Código del Trabajo art. 154 bis ya no es la norma de reserva de información.** Desde
   la Ley 21.643 trata del protocolo de acoso y violencia. La pista del encargo estaba mal.
3. **"El agente propone, una persona decide" no basta por sí solo** frente al art. 8 bis de
   la Ley 19.628 (texto nuevo): habla de decisiones "basadas en" el tratamiento automatizado,
   sin la palabra "únicamente". Ver DAT5.
4. **Un certificado de antecedentes subido igual se guarda como archivo y se envía al modelo**
   (el repo solo descarta la ficha). Ver DAT6.

## Base normativa consultada

| Norma | idNorma | Artículos revisados | Vigente | Observación |
|---|---|---|---|---|
| Ley 21.719 (reforma de datos personales y creación de la Agencia) | 1209272 | Transitorios primero a octavo | Publicada 13-dic-2024. Con vigencia diferida: sus artículos primero, segundo y tercero rigen desde el 15-oct-2027 | LeyChile: "Con Vigencia Diferida por Fecha, vigenteDesde 2027-10-15" |
| Ley 21.855 (modifica la Ley 21.719) | 1230520 | Artículo único y transitorios | Sí, publicada 23-nov-2026, vigente desde 2026-11-23 | Cambia la vigencia al 15-oct-2027 y amplía el Consejo a cinco consejeros |
| Ley 19.628, texto hoy vigente (versión 2023-05-09, vigente hasta 2027-10-14) | 141599 | 2, 4, 10 | Sí, hasta el 14-oct-2027 | Los arts. 6, 7, 9, 11, 12, 14, 16 y 23 del texto vigente no se pudieron cargar: sin verificar |
| Ley 19.628, texto nuevo (versión 2027-10-15, de la Ley 21.719) | 141599 | 2, 3, 8 bis, 12, 13, 14, 15 bis, 15 ter, 16, 16 bis, 16 ter, 34 bis | No vigente todavía: rige desde el 15-oct-2027 | LeyChile lo marca "El texto de esta versión no se encuentra vigente" |
| Ley 19.628, texto nuevo, arts. 14 bis, 14 ter, 14 quáter, 14 sexies, 25, 27, 34 ter, 34 quáter y 35 | 141599 | Los citados | No vigente todavía | **No leídos en la API** (cuota). Leídos en el texto publicado en el Diario Oficial del 13-dic-2024 (CVE 2583630, PDF). Rotulados "texto del Diario Oficial". No se cotejó contra modificaciones posteriores |
| Código del Trabajo (DFL 1) | 207436 | 154 bis, texto vigente y texto de 2023-06-01 | Sí | El 154 bis vigente es el de la Ley 21.643 (protocolo de acoso). La reserva de información estaba en el 154 bis hasta esa ley |
| Decreto 662 (reglamento de modelos de prevención de infracciones, art. 49) | 1227971 | Solo título y fecha | Publicado 9-sep-2026 | Solo se vio el listado de la búsqueda. Contenido sin revisar |
| Resolución Exenta 202503748 (cláusulas contractuales modelo para transferencias internacionales) | 1219636 | Solo título y fecha | Publicada 19-dic-2025 | Se desconoce el organismo emisor y su contenido: sin verificar |
| Decreto 12 (comisión asesora ministerial para implementar la Ley 21.719) | 1214293 | Solo título y fecha | Publicado 17-jun-2025 | No es reglamento de la ley |

Criterios administrativos (Dirección del Trabajo, leídos en dt.gob.cl el 19-dic-2026):
ORD. N°2927/58 de 28-dic-2021 y ORD. N°614 de 4-dic-2026. Ver DAT1 y DAT4.

---

# DAT1 · Régimen vigente hoy de la ley de datos personales

**Estado:** VERIFICADA EN LEYCHILE, PENDIENTE DE CONFIRMACIÓN
**Auditoría:** SIN AUDITAR (2026-12-19)
**Consulta a LeyChile:** 19 de diciembre de 2026, entre 07:10 y 07:33 (hora de Chile)
**Origen del punto:** `contenido/legal/metodo/criterios-por-especialidad.md` (criterio 3, "Régimen según la fecha"). Condiciona todas las fichas DAT.
**Criterios aplicados:** datos personales (régimen según la fecha), auditoría (¿está bien calificado el régimen temporal?).

## Pregunta
¿Rige hoy la reforma de datos personales (Ley 21.719) o se postergó? ¿Qué dicen los
transitorios, quién fiscaliza, desde cuándo puede sancionar y qué reglamentos existen?

## Respuesta propuesta
**Se postergó.** Hoy rige la Ley 19.628 en su texto antiguo. La reforma, incluido su régimen
de infracciones y multas, rige desde el **15 de octubre de 2027** (Ley 21.855, publicada el 23 de
noviembre de 2026). La Agencia de Protección de Datos Personales no puede sancionar antes de
esa fecha: sus instrucciones solo obligan desde ella. La plataforma puede diseñarse para el
estándar nuevo, pero no puede presentarlo como exigible hoy.
[POR CONFIRMAR CON EL ABOGADO]

## Respaldo
| Norma | Artículo | Texto vigente (literal, breve) | Vigencia a la fecha de consulta | Dato de la norma en LeyChile |
|---|---|---|---|---|
| Ley 21.719 | Primero transitorio | "Las modificaciones a las leyes N° 19.628, sobre protección de la vida privada; N° 20.285, sobre acceso a la información pública, y N° 19.496, que establece normas sobre protección de los derechos de los consumidores, contenidas en los artículos primero, segundo y tercero permanentes de la presente ley, respectivamente, entrarán en vigencia el 15 de octubre de 2027." | Vigente (texto dado por la Ley 21.855) | Nota: "Ley 21855 Art. Único N° 2 D.O. 23.11.2026" |
| Ley 21.855 | Artículo único, N° 2 | Sustituye la frase "día primero del mes vigésimo cuarto posterior a la publicación de esta ley en el Diario Oficial" por "15 de octubre de 2027" | Vigente desde 2026-11-23 | idNorma 1230520, promulgada 19-nov-2026 |
| Ley 21.719 | Cuarto transitorio | "Mientras la presente ley no entre en vigencia, el Consejo sólo podrá ejercer las funciones que establecen los literales a), b), g) y h) del artículo 30 bis, y las que establece el artículo 30 ter ... sin perjuicio de que cualquier instrucción o norma general que dicte sólo tendrá fuerza obligatoria a partir de la entrada en vigencia de la presente ley." | Vigente | Modificado por Ley 21.806 (5-feb-2026) y Ley 21.855 |
| Ley 21.719 | Sexto transitorio | "Durante los primeros doce meses luego de la entrada en vigencia de esta ley, en los casos en que proceda alguna sanción para empresas calificadas como de menor tamaño ... la Agencia podrá aplicar como sanción una amonestación por escrito" | Vigente; correrá desde el 15-oct-2027 | Sin modificaciones anotadas |
| Ley 21.719 | Segundo transitorio | "Los reglamentos referidos en la presente ley deberán dictarse dentro de los seis meses siguientes a la publicación de esta ley en el Diario Oficial. El reglamento al que se refiere el artículo 26 deberá dictarse dentro de los seis meses desde la entrada en vigencia de la presente ley" | Vigente | Modificado por Ley 21.755 (11-jul-2025) |
| Ley 19.628 | (versiones) | Versión vigente: desde 2023-05-09 hasta 2027-10-14. Siguiente versión: desde 2027-10-15 | Ver columna anterior | `versiones_norma` id 141599: única modificatoria pendiente, la Ley 21.719 |
| Ley 19.628 (texto nuevo) | 35 (texto del Diario Oficial) | Multas: leves "hasta 5.000 unidades tributarias mensuales", graves "hasta 10.000", gravísimas "hasta 20.000" | No vigente todavía | Verificado solo en el PDF del Diario Oficial |

Criterio administrativo: la Dirección del Trabajo, ORD. N°614 de 4-dic-2026, da la misma fecha
("15.10.2027") y anticipa que los datos biométricos quedarán sujetos al art. 16 ter. No
declara reconsiderar otros dictámenes (leído en dt.gob.cl el 19-dic-2026).

Prensa (solo pista, no fuente de un hecho): informa que el Senado rechazó en mayo de 2026 la
primera propuesta de consejeros y que el Presidente envió una nueva el 1-dic-2026, con
votación pendiente. Si el Consejo está constituido hoy: **sin verificar en fuente primaria**.

## Excepciones y zonas grises
- Lectura A (la que adopta esta ficha): hasta el 15-oct-2027 las obligaciones exigibles son
  las del texto antiguo de la Ley 19.628 (por ejemplo, art. 4: tratamiento solo si la ley lo
  autoriza o el titular consiente "expresamente", con autorización "por escrito"; art. 10:
  datos sensibles solo con ley, consentimiento o beneficios de salud). El estándar nuevo es
  buena práctica y preparación. Riesgo si se adopta: se subestima el costo de adaptación y
  se puede llegar a octubre de 2027 con datos recogidos sin la información que la ley nueva
  exigirá (arts. 12, 14 ter).
- Lectura B: tratar el estándar nuevo como exigible desde ya. Riesgo si se adopta: la
  plataforma afirma como obligación algo que todavía no lo es, y puede pedir al trabajador
  consentimientos que el texto antiguo no exige y que la ley nueva presume no libres cuando no
  son necesarios (art. 12 nuevo).
- Los datos recogidos hoy se seguirán tratando después del 15-oct-2027: la plataforma debe
  poder acreditar entonces su licitud (art. 3 a, nuevo). Conviene recoger desde ahora con la
  información y el registro que exigirá la ley nueva.
- Reglamentos: la ley manda dictarlos, pero **solo se verificó uno** en LeyChile (Decreto 662,
  modelos de prevención de infracciones, publicado el 9-sep-2026). No se pudo verificar si
  existe el reglamento del art. 26 (comunicación o cesión de datos), que según el transitorio
  se dicta desde la entrada en vigencia, ni otros.
- Quién fiscaliza hoy: la Agencia no tiene aún potestad sancionatoria. Bajo el texto antiguo,
  el recurso del titular es judicial (reclamo del art. 16 antiguo): **sin verificar**, el
  artículo no cargó. La Dirección del Trabajo ya revisa sistemas de control de asistencia
  (ORD. N°614).

## Qué debe decir la plataforma
Ningún texto de pantalla debe citar la Ley 21.719 como exigible hoy. Si hace falta mencionar
el régimen, en el aviso de privacidad (ver DAT3): "La nueva ley de datos personales entra en
vigencia el 15 de octubre de 2027. Esta plataforma se diseña pensando en ella." [propuesta;
no afirma cumplimiento]

## Qué debe hacer el agente
Nada que dependa de la Ley 21.719 como obligación presente. Ante una consulta de régimen,
responder con la fecha y derivar a una persona abogada. Cualquier cita legal de datos
personales en un texto del agente lleva "(vigencia desde el 15-oct-2027)" si es de la ley nueva.

## Riesgo de afirmarlo mal
Perjudica a la constructora y al contratista: un texto que diga "cumplimos la Ley 21.719" en
2026 es una afirmación falsa o prematura; y el error inverso (creer que no hay nada exigible)
ignora el art. 4 antiguo, que ya exige autorización informada y por escrito para tratar datos
sin ley que lo autorice.

## Lo que no se pudo verificar
- Texto de los arts. 6, 7, 9, 11, 12, 14, 16 y 23 de la Ley 19.628 vigente (no cargaron).
- Si el Consejo Directivo de la Agencia está constituido a hoy (solo prensa).
- Qué otros reglamentos existen y su contenido (Decreto 662 solo por título).
- Si el ORD. N°2927/58 de la DT fue reconsiderado después de 2021: el texto leído se cortó
  antes de "Concordancias". `[NO VERIFICADO]`

## Relacionado
DAT2, DAT3, DAT4, DAT5, DAT6. Repo: `CLAUDE.md` sección 15, `contenido/legal/metodo/criterios-por-especialidad.md`.

---

# DAT2 · Qué datos se piden en la solicitud y cuáles solo al contratar

**Estado:** VERIFICADA EN LEYCHILE, PENDIENTE DE CONFIRMACIÓN
**Auditoría:** SIN AUDITAR (2026-12-19)
**Consulta a LeyChile:** 19 de diciembre de 2026, entre 07:10 y 07:33 (hora de Chile)
**Origen del punto:** `CLAUDE.md` sección 15 (viñeta "Solicitud y contrato por separado"); `agente/instrucciones/03-ingreso-trabajador-nuevo.md` (última viñeta de "POR CONFIRMAR").
**Criterios aplicados:** datos personales (minimización por etapa, datos sensibles), laboral (realidad sobre papel), auditoría.

## Pregunta
¿Es correcta la regla "datos mínimos en la solicitud; previsión, salud y banco recién al
contratar"? ¿Qué lista de datos corresponde a cada etapa?

## Respuesta propuesta
La regla del repo va en la dirección correcta y se apoya en el principio de proporcionalidad
(art. 3 c, nuevo) y en que los datos precontractuales se suprimen si no hay contrato (art. 14 d,
nuevo). Pero está incompleta: (1) el **número de cuenta bancaria** no lo usa ningún cruce del
agente, así que probablemente no debe pedirse en la plataforma; (2) el **correo personal** se
pide solo si el trabajador elige firma electrónica; (3) la **foto de la cédula por los dos
lados** debe justificarse dato por dato; (4) lo guardado como imagen conserva todo lo que la
cédula trae, aunque la ficha lo descarte. Lista por etapa en la tabla.
[POR CONFIRMAR CON EL ABOGADO]

## Respaldo
| Norma | Artículo | Texto vigente (literal, breve) | Vigencia a la fecha de consulta | Dato de la norma en LeyChile |
|---|---|---|---|---|
| Ley 19.628 (texto nuevo) | 3 c | "Los datos personales que se traten deben limitarse estrictamente a aquéllos que resulten necesarios, adecuados y pertinentes en relación con los fines del tratamiento." | No vigente hasta el 15-oct-2027 | Ley 21.719 Art. primero N° 6 |
| Ley 19.628 (texto nuevo) | 14 d | "Suprimir o anonimizar los datos personales del titular cuando fueron obtenidos para la ejecución de medidas precontractuales." | No vigente hasta el 15-oct-2027 | Ley 21.719 Art. primero N° 8 |
| Ley 19.628 (texto nuevo) | 13 c | Es lícito el tratamiento "necesario para la celebración o ejecución de un contrato entre el titular y el responsable, o para la ejecución de medidas precontractuales adoptadas a solicitud del titular" | No vigente hasta el 15-oct-2027 | Ley 21.719 |
| Ley 19.628 (texto nuevo) | 14 quáter (texto del Diario Oficial) | "por defecto, sólo sean objeto de tratamiento los datos personales específicos y estrictamente necesarios para dicha actividad. Para ello, se tendrá en consideración el número de datos recogidos, la extensión del tratamiento, el plazo de conservación y su accesibilidad." | No vigente hasta el 15-oct-2027 | Solo en el PDF del Diario Oficial |
| Ley 19.628 (texto vigente) | 4 | "El tratamiento de los datos personales sólo puede efectuarse cuando esta ley u otras disposiciones legales lo autoricen o el titular consienta expresamente en ello." | Vigente | versión 2023-05-09 |

Hechos del repo: la solicitud trae nombre, RUT, imagen de la cédula y función
(`03-ingreso-trabajador-nuevo.md`). `DatosContratacion` guarda AFP, salud (Fonasa o isapre),
banco, tipo y número de cuenta (`prisma/schema.prisma`). El agente cruza cotizaciones con las
planillas y el F30-1, no con lo que el trabajador declaró (`08-control-mensual.md`). El lector
descarta nacimiento, nacionalidad y tipo de identificación (`agente/resguardo.ts`), pero el
archivo con la imagen queda guardado (`agente/lecturas.ts`, `Documento.ruta`).

### Propuesta de lista por etapa

| Etapa | Dato | ¿Se pide? | Quién lo recibe | Base de licitud propuesta | Observación |
|---|---|---|---|---|---|
| Invitación | Teléfono | Sí (ya lo tiene el contratista) | Contratista | Medida precontractual (13 c nuevo) | Solo para enviar el enlace |
| Solicitud | Nombre y RUT | Sí | Contratista | Medida precontractual | Necesarios para armar el contrato y cruzar con la faena |
| Solicitud | Imagen de la cédula | Sí, con reserva | Contratista | Medida precontractual | Confirmar si hace falta el reverso. Con una cédula de la demo, comprobar qué datos trae el reverso: si no aporta un dato que la plataforma use, no se pide. La imagen guarda además fecha de nacimiento, nacionalidad y otros, que la ficha descarta |
| Solicitud | Función | Sí | Contratista | Medida precontractual | Para cubrir la faena del contrato marco |
| Solicitud | Correo personal | No en la solicitud | Contratista | Consentimiento a la firma electrónica | Pedirlo solo si elige firma electrónica (`06`): sirve para la copia |
| Solicitud | Aceptaciones (firma electrónica, aviso de privacidad) | Sí, separadas | Contratista | Ver DAT3 | Un registro por aceptación con versión del texto |
| Ingreso (legajo) | Examen de altura | Solo si hay faena en altura | Contratista | Obligación legal o evaluación de capacidad laboral (16 bis e nuevo), a confirmar | Guardar solo "apto" y la fecha de vigencia (ya es así) |
| Ingreso (legajo) | Permiso de trabajo | Solo si es extranjero | Contratista | Obligación legal, a confirmar por la ficha laboral | Guardar solo "autorizado hasta [fecha]" (ya es así) |
| Contratar | AFP | Solo si el contrato o el cruce la usa | Contratista | Contrato y obligación legal previsional (13 b y c nuevo) | Hoy ningún cruce del agente la usa. Decidir con la ficha laboral si el contrato la exige |
| Contratar | Sistema de salud (Fonasa o isapre) | Igual que AFP | Contratista | Igual que AFP | Es una afiliación, no un estado de salud. Zona gris: ver más abajo |
| Contratar | Banco, tipo y número de cuenta | **No, salvo que una función de la plataforma lo use** | Contratista | Ejecución del contrato (pago) | El pago de remuneraciones lo hace el empleador fuera de la plataforma. Hoy el dato lo ve el contratista en su pantalla de carga y no tiene otro uso. Retirarlo reduce el riesgo de filtración |
| Nunca | Certificado de antecedentes, diagnóstico, nacionalidad, edad, religión, afiliación sindical | No | | | Ver DAT4 y DAT6 |

## Excepciones y zonas grises
- Lectura A: Fonasa o isapre es un dato de afiliación y no revela el estado de salud. Riesgo
  si se adopta: "isapre" puede inferirse como nivel socioeconómico, que la definición nueva
  trata como sensible (art. 2 g nuevo: "la situación socioeconómica").
- Lectura B: tratarlo como dato de salud (sensible, art. 16 y 16 bis nuevos). Riesgo si se
  adopta: exigiría consentimiento expreso o una excepción que cubra "ámbito laboral o de
  seguridad social" (16 e nuevo); más carga de la que probablemente hace falta.
- Hoy rige el art. 4 antiguo: si ninguna ley autoriza el dato, hace falta autorización "por
  escrito" del titular. La obligación de cotizar sí es legal; el número de cuenta no lo es.
- Qué datos puede exigir la ley laboral en el contrato (Código del Trabajo) **no se verificó**
  aquí: lo cubre la ficha laboral del contrato.

## Qué debe decir la plataforma
En "Mis datos": "Para su solicitud necesitamos solo su nombre, su RUT, una foto de su cédula
y el cargo al que viene. Los demás datos se piden más adelante, solo si hacen falta."
[propuesta]

## Qué debe hacer el agente
Pedir los datos de uno en uno y solo los de la etapa en curso. No pedir correo personal,
AFP, salud ni banco en la solicitud. Si una solicitud no llega a contrato, marcarla para
supresión (ver DAT5, conservación). Cambio sugerido a `prisma/` y `app/`: ver "Cambios
propuestos".

## Riesgo de afirmarlo mal
Perjudica al trabajador: se acumulan datos sin uso (cuenta bancaria, imagen de cédula completa)
que, si se filtran, causan daño sin que la plataforma haya obtenido nada con ellos. Para la
constructora y el contratista: un tratamiento de datos innecesarios es infracción grave bajo
la ley nueva (art. 34 ter c, texto del Diario Oficial).

## Lo que no se pudo verificar
- Qué datos del trabajador exige la ley laboral al contrato y a la liquidación.
- Qué datos trae el reverso de la cédula.
- Si el aviso de privacidad debe mencionar el plazo de conservación hoy (la ley nueva lo
  exige, art. 14 ter i, texto del Diario Oficial).

## Relacionado
DAT1, DAT3, DAT4, DAT6. Repo: `agente/instrucciones/03-ingreso-trabajador-nuevo.md`, `prisma/schema.prisma` (`DatosContratacion`), `app/trabajador/contratacion/page.tsx`.

---

# DAT3 · Bases de licitud y consentimientos separados

**Estado:** VERIFICADA EN LEYCHILE, PENDIENTE DE CONFIRMACIÓN
**Auditoría:** SIN AUDITAR (2026-12-19)
**Consulta a LeyChile:** 19 de diciembre de 2026, entre 07:10 y 07:33 (hora de Chile)
**Origen del punto:** `CLAUDE.md` sección 11.2 (Trabajador, Bienvenida) y sección 15 (Firma en el teléfono); `agente/instrucciones/06-firma-electronica.md`.
**Criterios aplicados:** datos personales (bases de licitud y consentimientos separados), civil y contratos (textos de adhesión), laboral (el trabajador no es parte del contrato marco), auditoría.

## Pregunta
¿Cuál es la base de licitud de cada tratamiento principal, y qué debe ir en aceptaciones
separadas? ¿Qué textos propone el equipo legal para la pantalla de bienvenida?

## Respuesta propuesta
Casi todo el tratamiento descansa en **contrato, obligación legal e interés legítimo**, no en
consentimiento. Por eso la casilla de "política de privacidad" no debe presentarse como
consentimiento: es **acuse de que el trabajador fue informado**. Solo la **firma
electrónica** (una modalidad que el trabajador puede rechazar) es una aceptación genuina, y
va aparte. La ley nueva presume que el consentimiento no es libre cuando se pide en un
contrato sin ser necesario (art. 12), y el texto antiguo ya exige autorización informada y
"por escrito" cuando ninguna ley autoriza el tratamiento (art. 4).
[POR CONFIRMAR CON EL ABOGADO]

## Respaldo
| Norma | Artículo | Texto vigente (literal, breve) | Vigencia a la fecha de consulta | Dato de la norma en LeyChile |
|---|---|---|---|---|
| Ley 19.628 (texto nuevo) | 12 | "El consentimiento del titular debe ser libre, informado y específico en cuanto a su finalidad o finalidades." "Se presume que el consentimiento para tratar datos no ha sido libremente otorgado cuando el responsable lo recaba en el marco de la ejecución de un contrato o la prestación de un servicio en que no es necesario efectuar esa recolección." "Corresponde al responsable probar que contó con el consentimiento del titular" | No vigente hasta el 15-oct-2027 | Ley 21.719 Art. primero N° 8 |
| Ley 19.628 (texto nuevo) | 13 b, c, d | Sin consentimiento cuando sea necesario "para la ejecución o el cumplimiento de una obligación legal", "para la celebración o ejecución de un contrato entre el titular y el responsable", o "para la satisfacción de intereses legítimos del responsable o de un tercero, siempre que con ello no se afecten los derechos y libertades del titular" | No vigente hasta el 15-oct-2027 | Ley 21.719 |
| Ley 19.628 (texto nuevo) | 16 e | Datos sensibles sin consentimiento cuando sea "necesario para el ejercicio de derechos y el cumplimiento de obligaciones del responsable o del titular de datos, en el ámbito laboral o de seguridad social, y se realice en el marco de la ley" | No vigente hasta el 15-oct-2027 | Ley 21.719 |
| Ley 19.628 (texto vigente) | 4 | Tratamiento solo si "esta ley u otras disposiciones legales lo autoricen o el titular consienta expresamente"; "La autorización debe constar por escrito." "puede ser revocada, aunque sin efecto retroactivo" | Vigente | versión 2023-05-09 |
| Ley 19.628 (texto nuevo) | 14 ter (texto del Diario Oficial) | Información que el responsable debe mantener a disposición: política de tratamiento con fecha y versión, categorías de datos, finalidades, base de legitimidad, destinatarios, plazo de conservación, existencia de decisiones automatizadas | No vigente hasta el 15-oct-2027 | Solo en el PDF del Diario Oficial |

### Bases de licitud propuestas (mapa de tratamientos)

| Tratamiento | Base propuesta (texto nuevo) | Quién es responsable | Observación |
|---|---|---|---|
| Solicitud de ingreso (nombre, RUT, cédula, función) | Medidas precontractuales a solicitud del titular (13 c) | Contratista | Se suprime si no hay contrato (14 d) |
| Contrato de trabajo y anexos | Contrato (13 c) y obligación legal laboral (13 b) | Contratista | Datos de remuneración y jornada los pone el contratista |
| Cotizaciones y previsión | Obligación legal laboral y previsional (13 b) | Contratista | El mandante recibe la planilla por su derecho de información, no por el contrato del trabajador |
| Verificación del mandante (derecho de información) | Obligación o facultad legal (13 b), y subsidiariamente interés legítimo (13 d) | Constructora | La lista de documentos la fija la ficha de subcontratación. Con interés legítimo, el trabajador puede pedir ser informado del interés invocado (13 d) |
| Control diario de asistencia (marcas, horas) | Contrato y obligación legal de registro, a confirmar con la ficha laboral | Contratista y constructora, según quién opere el sistema | Si hay huella u otro dato biométrico, ver DAT4 |
| Firma electrónica | **Consentimiento** del trabajador a esa modalidad, previo y separado | Contratista | Rechazarla no debe tener costo para el trabajador (`06`) |
| Agente (lectura y cruce de documentos) | Misma base que la finalidad del documento leído | Constructora (si contrata la plataforma) | Ver DAT5 |
| Bitácora de la plataforma | Interés legítimo en acreditar lo ocurrido (13 d y 13 e), a confirmar | Constructora y contratista | El responsable debe poder acreditar la licitud (art. 3 a nuevo) |

## Excepciones y zonas grises
- Lectura A: aviso de privacidad como mero acuse de lectura (casilla "Leí y entendí"). Riesgo
  si se adopta: nulo en lo jurídico, pero la casilla no prueba que el trabajador entendió.
- Lectura B: aviso de privacidad como "consentimiento". Riesgo si se adopta: se confunde la
  base (contrato u obligación legal) con consentimiento, y el trabajador podría "revocarlo"
  (art. 12 nuevo) sin que eso detenga un tratamiento que la ley impone. Además, un
  consentimiento pedido sin necesidad se presume no libre.
- Mientras rija el texto antiguo, el art. 4 exige autorización por escrito cuando ninguna ley
  autoriza el tratamiento. Si una aceptación en pantalla cumple "por escrito" depende de la
  equivalencia de la firma electrónica (ficha de firma electrónica, otra área): **sin
  verificar aquí**.
- El trabajador no es parte del contrato marco: el aviso no puede basarse en una cláusula del
  contrato marco ni extender al trabajador obligaciones pactadas entre empresas.
- Si el contratista abre el enlace por el trabajador (sin teléfono), **quien acepta no puede
  ser el contratista**. El art. 12 nuevo exige mandatario "expresamente premunido de esta
  facultad". Esta ficha propone que en ese caso la aceptación de firma electrónica no se
  marque y se firme en papel.

## Qué debe decir la plataforma
**Propuesta de textos de la pantalla de bienvenida** (español neutro, de "usted", frases
cortas; dos tarjetas, cada una con su casilla propia, sin casillas marcadas de antemano y sin
que una condicione la otra). Marcados como **PROPUESTA, sin aprobación de abogado**.

**Tarjeta 1 · Su aviso de privacidad** (acuse de información)

> **Cómo usamos sus datos**
> Su empleador, [nombre del contratista], es el responsable de sus datos de ingreso y de contrato.
> La constructora [nombre del mandante] recibe solo los documentos laborales y de cotizaciones
> que necesita para verificar que se cumpla con usted.
> Un programa propone y una persona decide. Usted puede ver sus datos, pedir que los corrijan
> y decir "no calza" en la sección Mis días.
> Su cédula se usa para comprobar su nombre y su RUT. No le pedimos certificado de antecedentes.
> Para consultas: [correo del responsable, por definir]. Versión [fecha y versión del texto].
> Aviso: texto en revisión.
>
> [ ] Leí esta información.

**Tarjeta 2 · Firma desde el teléfono** (aceptación separada y opcional)

> **Firmar desde el teléfono**
> Puede firmar sus documentos de trabajo desde el teléfono o en papel, en la obra. Usted elige.
> Si firma desde el teléfono, le enviamos una copia a su correo personal, y el documento queda
> guardado sin posibilidad de cambiarlo.
> Si prefiere papel, no pasa nada: firmará en la obra.
> Puede cambiar de opinión antes de firmar cada documento.
> En esta demostración la firma es simulada.
>
> [ ] Acepto firmar mis documentos de trabajo desde el teléfono.
> [ Prefiero firmar en papel ]

Notas de uso: (1) la tarjeta 1 es obligatoria para avanzar solo en el sentido de que debe
mostrarse; no puede condicionar la tarjeta 2; (2) la plataforma registra cada aceptación con
el texto y su versión (ya lo hace `Consentimiento.versionTexto`); (3) el texto no dice "es
legal" ni "vale igual" que el papel; (4) se debe completar con el nombre del responsable y un
medio de contacto reales antes de usarlo con datos reales: la demo usa datos inventados.

## Qué debe hacer el agente
No enviar nada a firma electrónica sin la aceptación de la tarjeta 2 ya registrada (coincide
con `06`). No presentar nunca la tarjeta 1 como consentimiento. Si el trabajador rechaza la
tarjeta 2, ofrecer papel sin insistir. Etiquetar en el producto el registro `privacidad`
como "acuse de información" (cambio sugerido en "Cambios propuestos").

## Riesgo de afirmarlo mal
Perjudica a la constructora y al contratista, que no podrían acreditar la licitud (art. 3 a y
art. 12 nuevos) si la base real (contrato u obligación legal) se disfraza de consentimiento, y
al trabajador, a quien se le haría creer que puede detener el tratamiento laboral revocando.

## Lo que no se pudo verificar
- Si una aceptación en pantalla cumple "por escrito" (art. 4 antiguo): depende de la ley de
  firma electrónica, fuera de esta ficha.
- Qué base legal exacta autoriza el control diario de asistencia por el mandante.
- El texto antiguo de los arts. 6, 7, 9, 11, 12 y 14 de la Ley 19.628 (deber de información,
  finalidad, secreto): no cargó.

## Relacionado
DAT1, DAT2, DAT4, DAT5. Repo: `agente/instrucciones/06-firma-electronica.md`, `prisma/schema.prisma` (`Consentimiento`), `CLAUDE.md` sección 11.2.

---

# DAT4 · Qué ve el mandante y qué ve cada rol; datos sensibles que la plataforma toca

**Estado:** PROPUESTA (la lista de documentos que el mandante puede pedir depende de la ficha de subcontratación, otra área)
**Auditoría:** SIN AUDITAR (2026-12-19)
**Consulta a LeyChile:** 19 de diciembre de 2026, entre 07:10 y 07:33 (hora de Chile)
**Origen del punto:** `CLAUDE.md` sección 11.1 y 15 ("Qué documentos puede ver el mandante"); `lib/permisos/README.md` ("Pendiente de legal"); `agente/instrucciones/00-rol-y-limites.md` (última viñeta).
**Criterios aplicados:** datos personales (quién ve qué, datos sensibles, de obligación a control), laboral (responsabilidad en la cadena: qué herramientas tiene el mandante), auditoría.

## Pregunta
¿Qué datos y documentos del trabajador puede ver el mandante, frente a lo que el trabajador
subió? ¿Qué ve cada rol? ¿Qué reglas hay para datos sensibles (salud, biometría, antecedentes)?

## Respuesta propuesta
Desde datos personales, el límite es el mismo en todos los roles: **ver solo lo necesario
para la finalidad de cada uno**. Para el mandante, la finalidad es verificar el cumplimiento
de las obligaciones laborales y previsionales del contratista; por eso conviene que vea el
**estado** (al día o falta, hasta qué fecha) y el documento completo solo cuando la
verificación lo exige (contrato, planilla de cotizaciones, F30-1). La lista concreta de
documentos exigibles la fija la ficha de subcontratación. Hay tres huecos en el filtro actual
(`lib/permisos/index.ts`): planillas de pago con trabajadores de otras obras, comentarios
libres del trabajador y descuentos que revelan afiliación sindical.
[POR CONFIRMAR CON EL ABOGADO]

## Respaldo
| Norma | Artículo | Texto vigente (literal, breve) | Vigencia a la fecha de consulta | Dato de la norma en LeyChile |
|---|---|---|---|---|
| Ley 19.628 (texto nuevo) | 3 c, 3 h | Proporcionalidad: datos "estrictamente necesarios, adecuados y pertinentes". Confidencialidad: "El responsable de datos personales y quienes tengan acceso a ellos deberán guardar secreto" | No vigente hasta el 15-oct-2027 | Ley 21.719 Art. primero N° 6 |
| Ley 19.628 (texto nuevo) | 14 quáter (texto del Diario Oficial) | Protección desde el diseño y por defecto: se considera "el número de datos recogidos, la extensión del tratamiento, el plazo de conservación y su accesibilidad" | No vigente hasta el 15-oct-2027 | Solo en el PDF del Diario Oficial |
| Ley 19.628 (texto nuevo) | 2 g | Datos sensibles incluyen "la afiliación política, sindical o gremial, la situación socioeconómica ... los datos relativos a la salud, al perfil biológico humano, los datos biométricos" | No vigente hasta el 15-oct-2027 | Ley 21.719 Art. primero N° 5 |
| Ley 19.628 (texto nuevo) | 16 bis (último inciso y letra e) | Se prohíbe el tratamiento de datos de salud "recolectados en el ámbito laboral" "salvo que la ley expresamente autorice su tratamiento en casos calificados"; permite el tratamiento sin consentimiento "para fines de medicina preventiva o laboral, evaluación de la capacidad laboral del trabajador" | No vigente hasta el 15-oct-2027 | Ley 21.719 |
| Ley 19.628 (texto nuevo) | 16 ter | Biométricos: solo con consentimiento expreso e información sobre "la identificación del sistema biométrico usado", la finalidad, "el período durante el cual los datos biométricos serán utilizados" y cómo ejercer los derechos | No vigente hasta el 15-oct-2027 | Ley 21.719 |
| Ley 19.628 (texto vigente) | 10 | "No pueden ser objeto de tratamiento los datos sensibles, salvo cuando la ley lo autorice, exista consentimiento del titular o sean datos necesarios para la determinación u otorgamiento de beneficios de salud" | Vigente | versión 2023-05-09 |

Criterio administrativo: DT, ORD. N°2927/58 (28-dic-2021): para sistemas digitales de
asistencia, el trabajador "deberá previamente manifestar su conformidad por escrito en el
contrato individual o anexo de este", y los datos no contemplados en el art. 10 del Código del
Trabajo "deberán ser destruidos en un plazo no inferior a 90 días ni posterior a 120"
contados desde la renuncia o el despido. El dictamen dice reemplazar los N°1140/027 y
N°5849/133. Si fue reconsiderado después: `[NO VERIFICADO]`. DT, ORD. N°614 (4-dic-2026):
"El uso de una aplicación personal tampoco elimina el riesgo biométrico por sí mismo"; el
art. 16 ter regirá desde el 15-oct-2027.

### Matriz propuesta de visibilidad por rol

Lee: "Sí" = ve el dato o documento; "Estado" = ve solo si está al día, qué falta y la fecha
de vigencia; "No" = no lo ve.

| Dato o documento | Administrador de obra | Administrativo de obra | Contratista | Trabajador |
|---|---|---|---|---|
| Nombre y RUT | Sí (de su obra) | Sí (de su obra) | Sí (los suyos) | Sí (los propios) |
| Imagen de la cédula | **No** | **No** | Sí | Sí |
| Teléfono y correo personal | No | No | Sí | Sí |
| Contrato de trabajo y anexos | Sí | Sí | Sí | Sí |
| Papeles del legajo (derecho a saber, EPP, reglamento) | Sí | Sí | Sí | Sí |
| Examen de altura | Estado (apto y vigencia) | Estado | Estado | Sí |
| Permiso de trabajo | Estado ("hasta [fecha]") | Estado | Estado | Sí |
| Datos de contratación (AFP, salud, banco) | No | No | Sí | Sí |
| Solicitud, aceptaciones y su bitácora | No | No | Sí | Sí |
| Marcas de asistencia de la obra | Sí (de su obra) | Sí | Solo sus trabajadores | Solo sus días |
| Planilla de pago (liquidaciones) | **Solo las filas de trabajadores de esta obra** | Igual | Sí (las suyas) | Sus propias liquidaciones: confirmar |
| Planilla de cotizaciones y F30-1 | Sí | Sí | Sí | Sus propios días cotizados |
| Comentario libre de "no calza" | **Solo "reclamado" y el motivo estructurado** | Igual | Sí | Sí |
| Certificado de antecedentes | No (no se recibe) | No | No | No |

El filtro actual de `lib/permisos` ya oculta al mandante la solicitud, los consentimientos y
los datos de contratación (lo que va en esta matriz como "No"). Los puntos en negrita son
los huecos que esta ficha detecta.

### Reglas de manejo de datos sensibles (propuesta)

1. **Salud.** Solo "apto" o "no apto" y la fecha de vigencia del examen de altura (ya es la
   regla del repo). De una licencia médica, solo folio y fechas: pero el solo hecho de que
   exista una licencia puede ser un dato de salud. Mostrarla al mandante como "ausencia
   justificada hasta [fecha]", sin el folio. La ley nueva prohíbe tratar datos de salud
   recogidos en el ámbito laboral salvo ley que lo autorice o los casos del art. 16 bis
   (medicina laboral, capacidad laboral): lo guardado debe caber en alguno de ellos.
2. **Biometría.** La plataforma **no captura** datos biométricos: recibe el archivo de
   marcas del sistema de la obra. Debe seguir así. Quien opere el sistema biométrico (el
   mandante o el contratista) necesita consentimiento expreso e información específica
   (art. 16 ter nuevo) y, según la DT, la conformidad por escrito del trabajador. La
   plataforma no debe recibir ni guardar plantillas, huellas ni imágenes del rostro. Si el
   archivo de marcas trae un identificador biométrico, se descarta antes de guardar.
3. **Antecedentes.** Ver DAT6.
4. **Afiliación sindical y situación socioeconómica.** Las planillas de pago pueden traer
   cuotas sindicales, descuentos por pensión alimenticia o por préstamos. El lector no debe
   extraerlos ni guardarlos, y el mandante no los ve (columnas ocultas o filas de resumen).
5. **Remuneración.** Lectura A: dato laboral común. Lectura B: "situación socioeconómica"
   (sensible). Riesgo de la lectura A: tratarlo sin la cautela que la B exigiría. Propuesta:
   tratarlo con las cautelas de dato sensible (acceso restringido, sin copia al correo del
   mandante) mientras el abogado decide; el art. 16 e nuevo permite el tratamiento laboral
   "en el marco de la ley".

## Excepciones y zonas grises
- Lectura A: el mandante ve todo documento laboral y previsional del trabajador de su obra
  (el filtro actual `DOCUMENTOS_DEL_MANDANTE`). Riesgo si se adopta: `papel_legajo` es una
  categoría amplia, y el mandante podría terminar viendo más de lo que su derecho de
  información justifica (por ejemplo, un examen médico completo subido por error).
- Lectura B (la que adopta la matriz): el mandante ve el estado y solo ve el documento
  completo cuando la verificación lo exige. Riesgo si se adopta: el administrativo no puede
  revisar cualquier discrepancia sin pedirla; hay que definir el mecanismo de acceso
  excepcional con registro en bitácora.
- Una planilla de pago o de cotizaciones del contratista cubre a **todos sus trabajadores**,
  incluidos los de otras obras y los de otros mandantes. Cargarla completa al expediente de un
  mandante entrega datos de personas que no trabajan para él.
- Lo que sube el trabajador por iniciativa propia (por ejemplo, un comprobante médico) no
  entra al alcance del mandante por defecto.

## Qué debe decir la plataforma
Al administrador de obra, junto a un documento que ve solo en estado: "Se muestra solo lo
necesario para verificar el cumplimiento. El documento completo lo tiene el contratista."
[propuesta]

## Qué debe hacer el agente
Reportar al mandante estados y fechas, no contenido. No incluir en mensajes al mandante datos
de otros contratistas ni de trabajadores ajenos a su obra. Si un documento trae un dato fuera
de su finalidad (diagnóstico, sindicato), no copiarlo a ningún campo y avisar al contratista
que suba el documento correcto (ya es la regla de `00-rol-y-limites.md` para licencias).

## Riesgo de afirmarlo mal
Perjudica al trabajador (exposición de datos de salud, sindicales o de remuneración ante
quien no necesita verlos) y a la constructora (tratamiento de datos innecesarios, y
vulneración del deber de confidencialidad, que la ley nueva trata como infracción grave y,
si son sensibles, gravísima: arts. 34 ter i y 34 quáter d, texto del Diario Oficial).

## Lo que no se pudo verificar
- Qué documentos puede exigir el mandante por su derecho de información: depende de la ficha
  de subcontratación, que verifica la base legal. Esta ficha solo fija el filtro de datos.
- Si la liquidación de remuneraciones es obligatoria entregarla al mandante.
- Si el ORD. N°2927/58 fue reconsiderado. `[NO VERIFICADO]`
- Quién es el responsable del sistema biométrico de la obra (depende del contrato marco real).

## Relacionado
DAT2, DAT3, DAT5, DAT6. Repo: `lib/permisos/index.ts` (`DOCUMENTOS_DEL_MANDANTE`), `lib/permisos/README.md`, `agente/instrucciones/07-control-diario.md`, `agente/instrucciones/00-rol-y-limites.md`.

---

# DAT5 · Decisiones automatizadas, roles de tratamiento, impacto, conservación y "Mis días"

**Estado:** PROPUESTA (parte del respaldo viene del texto del Diario Oficial y no de la API)
**Auditoría:** SIN AUDITAR (2026-12-19)
**Consulta a LeyChile:** 19 de diciembre de 2026, entre 07:10 y 07:33 (hora de Chile)
**Origen del punto:** `agente/instrucciones/00-rol-y-limites.md` ("Qué solo propone"); `CLAUDE.md` secciones 10 y 11.2 (Mis días); `agente/instrucciones/10-cierre.md` (última viñeta).
**Criterios aplicados:** datos personales (decisiones automatizadas, evaluación de impacto, de obligación a control), laboral (realidad sobre papel), civil (el día del conflicto), auditoría.

## Pregunta
Si el agente propone y una persona decide, ¿qué derechos y deberes nacen? ¿Quién es
responsable y quién encargado? ¿Se necesita evaluación de impacto? ¿Cuánto se conserva? ¿Qué
derechos tiene el trabajador sobre "Mis días"?

## Respuesta propuesta
1. **El veredicto del agente debe tratarse como decisión automatizada** para efectos de
   protección, aunque una persona firme: el art. 8 bis habla de decisiones "basadas en" el
   tratamiento automatizado, sin exigir que sean exclusivas. Debe haber explicación, revisión
   humana real y posibilidad de oponerse.
2. **Responsable y encargado:** el contratista es responsable de los datos de sus
   trabajadores; la constructora, de los datos que trata para verificar; la plataforma actúa
   como **encargada** de quien la contrate, con el contrato que exige el art. 15 bis.
3. **Evaluación de impacto:** probablemente exigible desde el 15-oct-2027 (art. 15 ter), antes de
   operar con datos reales. Conviene hacerla antes.
4. **Conservación:** "no borra nada de una carpeta cerrada" (`10-cierre.md`) choca con el
   principio de proporcionalidad. Hay que fijar plazos por clase de dato.
5. **Mis días:** "confirmar" y "no calza" son el ejercicio de derechos de acceso y
   rectificación y del principio de calidad; deben llegar a una persona.
[POR CONFIRMAR CON EL ABOGADO]

## Respaldo
| Norma | Artículo | Texto vigente (literal, breve) | Vigencia a la fecha de consulta | Dato de la norma en LeyChile |
|---|---|---|---|---|
| Ley 19.628 (texto nuevo) | 8 bis | "El titular de datos tiene derecho a oponerse y a no ser objeto de decisiones basadas en el tratamiento automatizado de sus datos personales, incluida la elaboración de perfiles, que produzca efectos jurídicos en él o le afecte significativamente." Excepciones: contrato, consentimiento previo y expreso, ley. "En todos los casos ... el responsable deberá adoptar las medidas necesarias para asegurar los derechos y libertades del titular, su derecho a la información y transparencia, el derecho a obtener una explicación, a la intervención humana, a expresar su punto de vista y a solicitar la revisión de la decisión." | No vigente hasta el 15-oct-2027 | Ley 21.719 Art. primero N° 7 |
| Ley 19.628 (texto nuevo) | 2 w | "Elaboración de perfiles: toda forma de tratamiento automatizado de datos personales que consista en utilizar esos datos para evaluar, analizar o predecir aspectos relativos al rendimiento profesional ... fiabilidad, comportamiento, ubicación o movimientos de una persona natural." | No vigente hasta el 15-oct-2027 | Ley 21.719 |
| Ley 19.628 (texto nuevo) | 2 n, 2 x | Responsable: quien "decide acerca de los fines y medios del tratamiento". Encargado: quien "trate datos personales, por cuenta del responsable de datos". | No vigente hasta el 15-oct-2027 | Ley 21.719 |
| Ley 19.628 (texto nuevo) | 15 bis | El encargado trata "conforme al encargo y a las instrucciones" del responsable. El contrato debe fijar "el objeto del encargo, la duración del mismo, la finalidad del tratamiento, el tipo de datos personales tratados, las categorías de titulares ... y los derechos y obligaciones de las partes". No puede delegar sin "autorización específica y por escrito". Si usa los datos para otro objeto "se le considerará como responsable de datos". Terminado el servicio, los datos "deben ser suprimidos o devueltos". | No vigente hasta el 15-oct-2027 | Ley 21.719 |
| Ley 19.628 (texto nuevo) | 15 ter | Evaluación de impacto "previo al inicio de las operaciones", "siempre" en: evaluación sistemática basada en "tratamiento o decisiones automatizadas ... que produzcan en ellos efectos jurídicos significativos"; "tratamiento masivo de datos o a gran escala"; "tratamiento de datos sensibles y especialmente protegidos, en las hipótesis de excepción del consentimiento" | No vigente hasta el 15-oct-2027 | Ley 21.719 |
| Ley 19.628 (texto nuevo) | 3 c | Los datos "pueden ser conservados sólo por el período de tiempo que sea necesario para cumplir con los fines del tratamiento, luego de lo cual deben ser suprimidos o anonimizados, sin perjuicio de las excepciones que establezca la ley. Un período de tiempo mayor requiere autorización legal o consentimiento del titular." | No vigente hasta el 15-oct-2027 | Ley 21.719 |
| Ley 19.628 (texto nuevo) | 14 d | "Suprimir o anonimizar los datos personales del titular cuando fueron obtenidos para la ejecución de medidas precontractuales." | No vigente hasta el 15-oct-2027 | Ley 21.719 |
| Ley 19.628 (texto nuevo) | 14 ter l, 14 sexies, 27 (texto del Diario Oficial) | Debe informarse "la existencia de decisiones automatizadas ... información significativa sobre la lógica aplicada, así como las consecuencias previstas". Las vulneraciones de seguridad se reportan a la Agencia. La transferencia internacional es lícita, entre otros casos, hacia un país de nivel adecuado o amparada por cláusulas contractuales con garantías | No vigente hasta el 15-oct-2027 | Solo en el PDF del Diario Oficial |

Hechos del repo: el lector envía el documento completo al modelo de lenguaje por la API del
proveedor (`agente/lector.ts`, SDK de Anthropic); la bitácora registra acciones y quién
aprobó (`prisma/schema.prisma`, `Bitacora`); `Correccion` registra el cambio de un
veredicto por una persona.

## Excepciones y zonas grises
- **¿Es el veredicto una "decisión" que "afecta significativamente"?** Lectura A: no, porque
  el agente solo propone y el ingreso lo decide el administrativo. Riesgo si se adopta: si la
  persona aprueba sin revisar (un sello), la decisión es de hecho automatizada y no hay
  explicación, revisión ni información al trabajador. Lectura B (la que adopta esta ficha):
  sí, porque el veredicto condiciona el ingreso a la obra y el pago del mes. Riesgo si se
  adopta: más deberes de información y de revisión, pero son de bajo costo (la plataforma ya
  muestra la cita y registra quién aprobó).
- **Quién es responsable de qué.** Lectura A: la plataforma como encargada de la constructora
  (el producto es "ayudante del administrador de obra", `00-rol-y-limites.md`). Lectura B:
  la plataforma como responsable propia de ciertas finalidades (por ejemplo, mejorar el
  agente o guardar registros para su producto). Riesgo de B: si usa datos para fines propios,
  el art. 15 bis la hace responsable por todo efecto legal. Propuesta: **ningún uso para
  fines propios** sin consentimiento aparte.
- El contratista y la constructora comparten datos. La figura de **corresponsabilidad** y la
  comunicación entre responsables no se verificó.
- El proveedor del modelo es un **subencargado extranjero**. La transferencia internacional
  exige amparo (art. 27, texto del Diario Oficial) y la delegación, autorización específica
  por escrito (art. 15 bis). En la demo, con datos inventados, no hay datos reales que
  transferir.
- "Bitácora que demuestre que decide una persona": la bitácora registra la aprobación, pero
  no el tiempo ni la revisión efectiva. Para que la separación sea demostrable, registrar
  qué vio la persona antes de aprobar (el documento y la cita abiertos).
- Conservación: **los plazos legales de guarda laboral y previsional no se verificaron**
  (otra ficha). Sin ellos no se puede fijar el máximo. La Dirección del Trabajo (ORD. N°2927/58)
  exige destruir entre 90 y 120 días desde el término los datos del sistema de asistencia
  digital no contemplados en el art. 10 del Código del Trabajo: aplica al sistema de asistencia
  de la obra, no necesariamente a la plataforma.
- "Mis días": el campo `comentarioTrabajador` es libre y el mandante ve `registrosDia` de su
  obra (`lib/permisos/index.ts`). Un comentario libre puede contener datos sensibles.

## Qué debe decir la plataforma
En el veredicto que ve el administrativo: "Propuesta del agente, con su cita. La decisión es
suya." [propuesta]

En "Mis días", junto al botón: "Si un día no calza, dígalo. Una persona lo revisará. Puede
pedir ver cómo se registró ese día." [propuesta]

En el aviso de privacidad (ver DAT3), una línea: "Un programa propone y una persona decide.
Usted puede pedir que una persona revise cualquier propuesta que lo afecte." [propuesta]

## Qué debe hacer el agente
- Cada veredicto lleva su cita y su explicación en frase corta (ya lo hace). Añadir la ruta
  para pedir revisión humana.
- No decidir nada que condicione a un trabajador sin pasar por una persona (ya es la regla).
- "No calza" de un trabajador: abrir caso al administrativo (ya es la regla de
  `00-rol-y-limites.md`) y no cerrar la carpeta (ya es la regla de `10-cierre.md`).
- Plazos propuestos de conservación, a validar con la ficha laboral: solicitud no aceptada,
  suprimir al rechazarse o vencer (propuesta práctica: 30 días, no es plazo legal); datos
  de contratación, hasta el término del contrato; legajo y cotizaciones, el plazo laboral que
  fije la ficha laboral; imagen de la cédula, hasta que el contratista acepte o rechace la
  solicitud.

## Riesgo de afirmarlo mal
Perjudica al trabajador, a quien se le niega la explicación o la revisión de algo que lo
afecta, y a la constructora, que no podría demostrar que una persona decidió. Frente a un
reclamo, "el agente solo propone" no se sostiene si la bitácora no muestra revisión real.

## Lo que no se pudo verificar
- Si la plataforma es responsable, encargada o corresponsable: depende del contrato real.
- El texto de los arts. 5 a 11 (derechos de acceso, rectificación, supresión, procedimiento
  ante el responsable): no se leyeron en esta sesión.
- Los plazos legales de conservación de documentos laborales y previsionales.
- Los arts. 14 ter, 14 sexies, 27, 34 ter y 35 solo en el texto del Diario Oficial.

## Relacionado
DAT1, DAT3, DAT4, DAT6. Repo: `agente/instrucciones/00-rol-y-limites.md`, `10-cierre.md`, `lib/permisos/index.ts`, `agente/lector.ts`, `prisma/schema.prisma` (`Bitacora`, `Correccion`, `RegistroDia`).

---

# DAT6 · Certificado de antecedentes y datos de condenas (ángulo de protección de datos)

**Estado:** PROPUESTA (el art. 25 se leyó en el texto del Diario Oficial y no en la API)
**Auditoría:** SIN AUDITAR (2026-12-19)
**Consulta a LeyChile:** 19 de diciembre de 2026, entre 07:10 y 07:33 (hora de Chile)
**Origen del punto:** `agente/instrucciones/00-rol-y-limites.md` ("No procesa antecedentes penales"); `agente/resguardo.ts`; ficha HAB4 (otro agente, habilitación).
**Criterios aplicados:** datos personales (datos sensibles y de condenas, minimización), laboral (no discriminación, a cargo de HAB4), auditoría.

## Pregunta
¿Qué dice la ley sobre datos de condenas penales y qué debe hacer la plataforma cuando le
suben un certificado de antecedentes?

## Respuesta propuesta
La Ley 19.628 nueva (art. 25) **solo permite a organismos públicos** tratar datos sobre la
comisión y sanción de infracciones penales, y solo para sus funciones legales; para un
particular (constructora, contratista, plataforma) la ley no establece una habilitación
general. Tratarlos expone a infracción grave, y vulnerar su confidencialidad es infracción
gravísima. Por eso la plataforma debe **rechazar el archivo en la subida, no guardarlo ni
enviarlo al modelo**, y no limitarse a descartar la ficha. Hoy el archivo se guarda y se
puede enviar al modelo, salvo que su nombre contenga "antecedentes".
[POR CONFIRMAR CON EL ABOGADO]

## Respaldo
| Norma | Artículo | Texto vigente (literal, breve) | Vigencia a la fecha de consulta | Dato de la norma en LeyChile |
|---|---|---|---|---|
| Ley 19.628 (texto nuevo) | 25 (texto del Diario Oficial) | "Los datos personales relativos a la comisión y sanción de infracciones penales, civiles, administrativas y disciplinarias sólo pueden ser tratados por los organismos públicos para el cumplimiento de sus funciones legales, dentro del ámbito de sus competencias y en los casos expresamente previstos en la ley." Además: "los datos personales relativos a la comisión y sanción de infracciones penales revisten carácter reservado y, salvo las disposiciones legales que autorizan su tratamiento, no podrán ser comunicados o cedidos a terceras personas por los organismos públicos que los posean." | No vigente hasta el 15-oct-2027 | Solo en el PDF del Diario Oficial (CVE 2583630). No leído en la API |
| Ley 19.628 (texto nuevo) | 34 quáter d, e (texto del Diario Oficial) | Infracción gravísima: "Vulnerar el deber de secreto o confidencialidad sobre los datos personales sensibles y datos personales relativos a la comisión y sanción de infracciones penales, civiles, administrativas y disciplinarias." También tratar o ceder "a sabiendas" datos sensibles "en contravención a las normas de esta ley" | No vigente hasta el 15-oct-2027 | Solo en el PDF |
| Ley 19.628 (texto nuevo) | 34 ter a (texto del Diario Oficial) | Infracción grave: "Tratar los datos personales sin ... un antecedente o fundamento legal que otorgue licitud al tratamiento" | No vigente hasta el 15-oct-2027 | Solo en el PDF |
| Ley 19.628 (texto nuevo) | 35 (texto del Diario Oficial) | Multa gravísima "hasta 20.000 unidades tributarias mensuales" | No vigente hasta el 15-oct-2027 | Solo en el PDF |
| Ley 19.628 (texto vigente) | 10 | Los datos sensibles solo se tratan con ley, consentimiento o beneficios de salud. Los antecedentes penales **no** están en el listado de sensibles del art. 2 g antiguo ni del nuevo | Vigente | versión 2023-05-09 |

Hechos del repo: `sonAntecedentes(nombre)` evita abrir el archivo **solo si el nombre contiene
"antecedentes"**; en otro caso el lector lo envía al modelo y recién después descarta la
ficha (`agente/lecturas.ts`, `agente/resguardo.ts`). `app/` no bloquea la subida. El archivo
queda en `Documento.ruta`, dentro del alcance del contratista.

## Excepciones y zonas grises
- Lectura A: el art. 25 se aplica solo a organismos públicos, por lo que un particular que
  recibe el certificado de la propia persona no lo infringe. Riesgo si se adopta: la ley
  nueva igual exige base de licitud (art. 34 ter a), principio de proporcionalidad y
  confidencialidad; y el trabajador no es libre de dar su consentimiento en una relación
  laboral para algo innecesario (art. 12 nuevo).
- Lectura B (la que adopta esta ficha): sin ley que lo autorice a un particular, es un dato
  que la plataforma no necesita para su finalidad, así que no se pide ni se trata. Riesgo si se
  adopta: si un cargo exige por ley el certificado, la exigencia la aplica una persona, caso a
  caso (HAB4), fuera de la plataforma.
- Aunque los antecedentes no figuren en la lista de sensibles, los datos de condenas tienen
  un régimen reforzado propio (art. 25 y 34 quáter d).

## Qué debe decir la plataforma
Al subir un archivo identificado como certificado de antecedentes: "La plataforma no revisa
ni guarda certificados de antecedentes. Si la obra necesita uno, lo decide una persona.
Hemos avisado al administrador de obra." [propuesta]

## Qué debe hacer el agente
1. No abrir, leer ni enviar al modelo un documento que parezca certificado de antecedentes.
2. Detectar por contenido y no solo por el nombre del archivo. Mientras no exista detección
   por contenido, pedir al contratista que no suba el certificado (ya lo dice `sistema.ts`,
   regla 8).
3. Derivar al administrador de obra con la nota "requiere revisión de una persona, caso a
   caso" (ya es la regla de `00-rol-y-limites.md`).
4. Si se detecta tras la lectura, eliminar el archivo y registrar en bitácora el hecho (sin
   contenido), no solo descartar la ficha.

## Riesgo de afirmarlo mal
Perjudica al trabajador (se expone un dato reservado, con riesgo de discriminación) y a la
constructora y al contratista (infracción grave o gravísima bajo la ley nueva, y riesgo
laboral por discriminación, a cargo de HAB4). "No guarda nada" es una afirmación inexacta
hoy: debe corregirse en `agente/resguardo.ts` y en la instrucción del agente.

## Lo que no se pudo verificar
- El art. 25 y las infracciones en la API: solo en el PDF del Diario Oficial, sin cotejo con
  modificaciones posteriores.
- Si alguna ley habilita a un particular a exigir certificado de antecedentes para un cargo
  (competencia de HAB4).
- Si `app/` rechaza algún tipo de archivo en la subida (no se revisó el código de las rutas).

## Relacionado
HAB4 (habilitación, otro agente), DAT2, DAT4, DAT5. Repo: `agente/instrucciones/00-rol-y-limites.md`, `agente/instrucciones/05-documentos-de-ingreso.md`, `agente/resguardo.ts`, `agente/lecturas.ts`, `agente/sistema.ts`.

---

## Cambios propuestos a otras áreas

Ninguno se aplicó. Cada uno es un texto para que lo apruebe el abogado y lo aplique el área
dueña.

| # | Archivo | Texto actual | Texto propuesto |
|---|---|---|---|
| 1 | `CLAUDE.md` sección 15, viñeta "Solicitud y contrato por separado" | "en la solicitud van datos mínimos; previsión, salud y banco se piden recién al contratar." | Agregar: "El número de cuenta bancaria no se pide en la plataforma salvo que una función lo use. El correo personal se pide solo si el trabajador elige firma electrónica. Ver `contenido/legal/normas/07-datos-personales.md` (DAT2)." |
| 2 | `CLAUDE.md` sección 15 (nueva viñeta) | (no existe) | "**Régimen de datos personales.** La Ley 21.719 rige desde el 15 de octubre de 2027 (Ley 21.855). Hasta entonces rige el texto antiguo de la Ley 19.628. Ningún texto de la plataforma presenta la ley nueva como exigible hoy." |
| 3 | `agente/instrucciones/00-rol-y-limites.md`, viñeta "No procesa antecedentes penales" | "No lee, no guarda y no decide nada sobre un certificado de antecedentes." | "No lee, no guarda ni envía al modelo un certificado de antecedentes. Si llega uno, no se abre, se elimina el archivo y se avisa al administrador de obra." (requiere cambio de código, ver #7) |
| 4 | `agente/instrucciones/10-cierre.md`, "Qué nunca hace" | "No borra nada de una carpeta cerrada." | "No borra el contenido de una carpeta cerrada mientras corra el plazo de conservación. Cumplido el plazo, una persona autoriza la supresión." (el plazo lo fija la ficha laboral) |
| 5 | `lib/permisos/index.ts` (`deMandante`, `documentos`) y `lib/permisos/README.md` | Visibilidad de documentos del mandante por tipo | Aplicar la matriz de DAT4: la imagen de la cédula y el comentario libre de "no calza" quedan fuera del alcance del mandante; planillas de pago y de cotizaciones se muestran solo con las filas de su obra |
| 6 | `prisma/schema.prisma` (`DatosContratacion`) y `app/trabajador/contratacion/page.tsx` | Se piden banco, tipo y número de cuenta | Quitar `banco`, `tipoCuenta` y `numeroCuenta`, o justificar su uso. Hoy ningún cruce los usa |
| 7 | `agente/lecturas.ts`, `app/` (subida de documentos) | Los antecedentes se detectan solo por el nombre del archivo | Detección por contenido antes de leer y rechazo en la subida, con eliminación del archivo |
| 8 | `agente/lector.ts` (instrucciones del lector) | Descarta nacionalidad, nacimiento, salud, antecedentes | Agregar: no extraer ni guardar cuotas sindicales, pensiones alimenticias, préstamos ni afiliación sindical de las liquidaciones |
| 9 | `app/trabajador` (pantalla de bienvenida), `Consentimiento.tipo = privacidad` | "aceptar la firma digital y la política de privacidad, por separado" | Dos tarjetas con los textos de DAT3. Etiquetar el registro `privacidad` como "acuse de información". Si el contratista abre el enlace por el trabajador, no registrar la aceptación de firma electrónica |
| 10 | `agente/instrucciones/06-firma-electronica.md`, "POR CONFIRMAR" | "Si el contratista puede operar el teléfono por un trabajador que no tiene celular" | Anotar que quien acepta en nombre de otro debe estar "expresamente premunido de esta facultad" (art. 12 nuevo); propuesta: firma en papel |

## Cambios que esta ficha pide a `contenido/legal/cambios-propuestos.md`

Los mismos diez de la tabla anterior, hasta que otra persona los pase a ese archivo (el
encargo prohíbe editar fuera de este archivo).

## Relacionado

- `contenido/legal/metodo/plantilla-ficha.md`
- `contenido/legal/metodo/criterios-por-especialidad.md`
- Fichas de otras áreas: HAB4 (habilitación, antecedentes), ficha de firma electrónica y ficha de subcontratación (derecho de información)
- Repo: `CLAUDE.md` secciones 11, 12, 13 y 15; `lib/permisos/README.md`; `agente/instrucciones/` (00, 03, 05, 06, 07, 10); `prisma/schema.prisma`
