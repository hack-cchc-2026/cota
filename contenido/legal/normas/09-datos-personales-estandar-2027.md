---
tags: [legal, normas, datos-personales]
updated: 2026-12-19
---

# Normas · Datos personales: lo exigible hoy y el estándar de diseño desde 2027 (EST1 a EST10)

Todo este archivo es propuesta para revisión de una persona abogada. Ninguna ficha está confirmada. Fecha de redacción: sábado 19 de diciembre de 2026.

## Cómo se lee este documento

**La Ley 21.719 no rige hoy.** La Ley 21.855 (DO 23 de noviembre de 2026) fijó su vigencia el **15 de octubre de 2027**. Hasta el 14 de octubre de 2027 rige la Ley 19.628 en su texto antiguo, y la Agencia no puede sancionar antes. Por orden del abogado, la plataforma NAZCA se diseña contra el estándar de 2027, porque el mercado ya está subiendo su nivel. Por eso cada tema separa dos columnas:

- **Exigible hoy**: lo que ya obliga (Ley 19.628 texto antiguo, Código del Trabajo, criterio de la Dirección del Trabajo).
- **Estándar de diseño desde 2027-10-15**: lo que obligará la Ley 21.719. Es buena práctica y preparación, **no se presenta a nadie como obligación vigente**.

Regla de redacción para toda pantalla y mensaje del agente: cualquier cita de la ley nueva lleva "(vigencia desde el 15 de octubre de 2027)". Ningún texto dice "la ley exige" ni "cumplimos la Ley 21.719" como hecho presente.

Este archivo no reemplaza `07-datos-personales.md` (fichas DAT1 a DAT6): las completa con la columna de diseño y con los artículos que esa ficha no pudo cargar. Donde la auditoría de `contenido/legal/auditorias/2026-12-19-auditoria-de-fichas.md` corrige a DAT6, vale la auditoría.

**Criterios aplicados** (de `metodo/criterios-por-especialidad.md`): datos personales (régimen según la fecha, minimización por etapa, bases de licitud, quién ve qué, decisiones automatizadas, evaluación de impacto), laboral (realidad sobre papel, responsabilidad en la cadena) y auditoría adversarial.

## Base normativa consultada

Consultas a LeyChile el 19 de diciembre de 2026 (28 de 30 permitidas; hora exacta no registrada). "Texto nuevo" es la versión con vigencia desde 2027-10-15 de la Ley 19.628 (idNorma 141599, texto dado por la Ley 21.719, art. primero). LeyChile lo marca "El texto de esta versión no se encuentra vigente".

| Norma | idNorma | Artículos leídos en esta sesión | Vigente | Observación |
|---|---|---|---|---|
| Ley 19.628, texto nuevo | 141599 | 3, 5, 6, 7, 8 bis, 11, 12, 14 ter, 14 quáter, 14 quinquies, 14 sexies, 15 bis, 15 ter, 25, 27, 34 ter, 34 quáter, 35 | No, rige desde 2027-10-15 | Texto literal leído en LeyChile. Los arts. 25, 14 ter, 14 quáter, 14 sexies, 27, 34 ter, 34 quáter y 35, que DAT1 a DAT6 solo habían leído en el PDF del Diario Oficial, quedan ahora verificados en la API |
| Ley 19.628, texto antiguo | 141599 | 4, 6, 7, 9, 11, 12, 16 | Sí, hasta el 14 de octubre de 2027 | Los arts. 4 y 10 se habían leído en DAT. El art. 16 antiguo (reclamo judicial) se leyó hoy |
| Ley 19.628, texto nuevo | 141599 | 2 (letras g, n, w, x), 13, 14 d, 16 bis, 16 ter | No, desde 2027-10-15 | **No releídos hoy**. Se citan como los leyó la ficha DAT1 a DAT5 (19 de diciembre de 2026, entre 07:10 y 07:33). Rotulados "leído en DAT" |
| Ley 19.628, texto antiguo | 141599 | 2 (letras g y o), 10, 21 | Sí | **No releídos hoy**. Se citan como los leyó HAB4 y DAT. Rotulados "leído en HAB4" o "leído en DAT" |
| Código del Trabajo (DFL 1) | 207436 | 510 | Sí | Plazos de prescripción. Art. 2 (discriminación): leído en HAB4 |
| Código Tributario (DL 830) | 6374 | 17 | Sí | Conservación de contabilidad y documentación mientras corra el plazo de revisión del SII |
| Ley 21.855 y Ley 21.719, transitorios | 1230520 y 1209272 | No releídos hoy | Sí | Régimen temporal verificado por DAT1 y por la auditoría |

Criterio administrativo (Dirección del Trabajo, verificado por otras fichas en dt.gob.cl, no releído hoy): Ord. 628 de 2017 y Ord. 541/24 de 2025 (antecedentes, ver HAB4); Ord. 2927/58 de 2021 (datos de asistencia digital, destrucción entre 90 y 120 días desde el término); Ord. 614 de 2026. Si fueron reconsiderados: no verificado.

---

# EST1 · Minimización por etapa; solicitud frente a contrato; cuenta bancaria y foto de la cédula

**Estado:** VERIFICADA EN LEYCHILE, PENDIENTE DE CONFIRMACIÓN
**Auditoría:** SIN AUDITAR (2026-12-19)
**Consulta a LeyChile:** 19 de diciembre de 2026 (hora no registrada)
**Origen del punto:** DAT2 y hallazgos de la auditoría sobre la ficha 07; `agente/instrucciones/03-ingreso-trabajador-nuevo.md`.

## Pregunta
¿Qué datos se piden en cada etapa y cuáles no deben pedirse nunca en la plataforma?

## Respuesta propuesta
Pedir en la solicitud solo nombre, RUT, función y una imagen del anverso de la cédula; AFP y sistema de salud solo si el contrato o un cruce los usa; **no pedir banco, tipo ni número de cuenta** (ningún cruce los usa); y no conservar la imagen de la cédula después de que el contratista acepte o rechace la solicitud.
[POR CONFIRMAR CON EL ABOGADO]

## Comparación

| | Exigible hoy (Ley 19.628 antigua, Código del Trabajo) | Estándar de diseño desde 2027-10-15 (Ley 21.719) | Qué hace la plataforma (decisión de diseño propuesta) | Estado de la plataforma hoy según el código |
|---|---|---|---|---|
| Regla | Art. 4: se tratan datos solo si una ley lo autoriza o el titular consiente expresamente, informado del propósito y "por escrito". Art. 9: usar los datos "sólo para los fines para los cuales hubieren sido recolectados" y mantenerlos exactos. El texto antiguo leído no trae un principio expreso de proporcionalidad. Qué datos exige la ley laboral al contrato: sin verificar | Art. 3 c: los datos "deben limitarse estrictamente a aquéllos que resulten necesarios, adecuados y pertinentes". Art. 14 quáter: por defecto solo los "estrictamente necesarios", considerando "el número de datos recogidos, la extensión del tratamiento, el plazo de conservación y su accesibilidad". Art. 34 ter c: tratar datos innecesarios es infracción grave | Lista por etapa (tabla siguiente). El dato que ninguna función usa no se pide | Se piden banco, tipo y número de cuenta en `DatosContratacion` y no los usa ningún cruce (auditoría, ficha 07). La imagen de la cédula queda en `Documento.ruta` aunque el lector descarte nacimiento y nacionalidad |
| Cuenta bancaria | No hay norma que la exija a la plataforma. El pago lo hace el empleador fuera de ella | Además, una vulneración de datos "de carácter económico, financiero, bancario" obliga a avisar a cada titular afectado (art. 14 sexies inc. 3) | No se pide. Si una función futura la usa, se justifica por escrito y se pide solo en esa etapa | Se pide y se guarda |
| Foto de la cédula | Art. 4 antiguo: autorización por escrito si ninguna ley autoriza | Art. 3 c y 14 quáter: solo lo necesario y por el tiempo necesario | Solo el anverso (nombre y RUT). Se extraen nombre y RUT, se compara con lo declarado y se elimina la imagen cuando el contratista decide. Se conserva solo "cédula verificada el [fecha]". Confirmar con una cédula de la demo si el reverso aporta un dato que la plataforma use; si no, no se pide | Se piden "los dos lados" y el archivo completo queda guardado |

**Lista por etapa propuesta**

| Etapa | Se pide | No se pide |
|---|---|---|
| Invitación | Teléfono (ya lo tiene el contratista) | Nada más |
| Solicitud | Nombre, RUT, función, imagen del anverso de la cédula | Correo personal, AFP, salud, banco, antecedentes |
| Firma electrónica (solo si el trabajador la elige) | Correo para la copia | |
| Contratar | AFP y sistema de salud solo si el contrato o un cruce los usa (zona gris en DAT2: la isapre puede inferir situación socioeconómica) | Banco, tipo y número de cuenta |
| Legajo | "Apto" y vigencia del examen de altura; "autorizado hasta [fecha]" del permiso de trabajo | Diagnósticos, contenido del examen |

## Excepciones y zonas grises
- Lectura A: el contrato de trabajo debe consignar ciertos datos (por ejemplo, forma y lugar de pago) y el contratista los necesita. Riesgo si se adopta: el dato se pide "por si acaso". Respuesta: el contrato lo redacta el contratista fuera de la plataforma; la plataforma no necesita el dato para cruzar nada.
- Lectura B (la que adopta esta ficha): la plataforma pide solo lo que usa. Riesgo: si una futura función de pagos lo necesita, habrá que reabrir la regla.
- Qué datos exige el Código del Trabajo al contrato y a la liquidación: **sin verificar aquí**.

## Qué debe decir la plataforma
"Para su solicitud necesitamos su nombre, su RUT, una foto del frente de su cédula y el cargo al que viene. Los demás datos se piden más adelante, solo si hacen falta." [propuesta]

## Qué debe hacer el agente
Pedir los datos de uno en uno y solo los de la etapa en curso. No pedir banco. Eliminar la imagen de la cédula al cerrarse la solicitud.

## Riesgo de afirmarlo mal
Perjudica al trabajador (datos sin uso que, si se filtran, causan daño sin beneficio) y a quien use la plataforma (infracción grave desde 2027 por datos innecesarios, art. 34 ter c). Decir "solo pedimos lo necesario" mientras se guarda la cuenta bancaria es una afirmación falsa.

## Lo que no se pudo verificar
- Qué datos exige el Código del Trabajo al contrato (lo cubre la ficha laboral).
- Qué trae el reverso de la cédula.
- Los arts. 13 y 14 d del texto nuevo se citan como los leyó DAT2, no releídos hoy.

## Relacionado
DAT2, EST2, EST7. Repo: `prisma/schema.prisma` (`DatosContratacion`), `app/trabajador/contratacion/page.tsx`, `agente/resguardo.ts`, `agente/lecturas.ts`.

---

# EST2 · Bases de licitud y consentimientos separados

**Estado:** VERIFICADA EN LEYCHILE, PENDIENTE DE CONFIRMACIÓN
**Auditoría:** SIN AUDITAR (2026-12-19)
**Consulta a LeyChile:** 19 de diciembre de 2026 (hora no registrada)
**Origen del punto:** DAT3; `CLAUDE.md` secciones 11.2 y 15.

## Pregunta
¿Qué base de licitud sostiene cada tratamiento y qué debe ir en aceptaciones separadas?

## Respuesta propuesta
Casi todo se sostiene en contrato, obligación legal o interés legítimo, no en consentimiento. La casilla de privacidad es un **acuse de información**, no un consentimiento. Solo la firma electrónica (que el trabajador puede rechazar sin costo) es una aceptación genuina, y va en tarjeta separada, sin casilla premarcada.
[POR CONFIRMAR CON EL ABOGADO]

## Comparación

| | Exigible hoy | Estándar de diseño desde 2027-10-15 | Qué hace la plataforma | Estado de la plataforma hoy según el código |
|---|---|---|---|---|
| Regla | Art. 4 antiguo: "sólo puede efectuarse cuando esta ley u otras disposiciones legales lo autoricen o el titular consienta expresamente"; el titular debe ser informado "respecto del propósito del almacenamiento de sus datos personales"; "La autorización debe constar por escrito"; revocable "sin efecto retroactivo", también por escrito | Art. 12: el consentimiento debe ser "libre, informado y específico", "previo" e "inequívoco", por declaración o "acto afirmativo"; revocable "en cualquier momento y sin expresión de causa" con medios "expeditos, fidedignos, gratuitos"; si lo otorga un mandatario, debe estar "expresamente premunido de esta facultad"; "Se presume que el consentimiento ... no ha sido libremente otorgado cuando el responsable lo recaba en el marco de la ejecución de un contrato ... en que no es necesario efectuar esa recolección"; el responsable debe probar el consentimiento y la licitud. Bases sin consentimiento (art. 13 b, c, d, leído en DAT3): obligación legal, contrato o medidas precontractuales, interés legítimo | Mapa de bases (tabla siguiente). Una aceptación por finalidad, con versión del texto, fecha, hora y dispositivo. Nada premarcado. Revocar la firma electrónica desde el mismo lugar donde se aceptó | Una pantalla con "aceptar la firma digital y la política de privacidad, por separado"; el registro `Consentimiento.tipo = privacidad` se presenta como consentimiento (DAT3). La auditoría pide recortar los textos a lo implementado |

**Mapa de bases propuesto** (de DAT3)

| Tratamiento | Base | Responsable |
|---|---|---|
| Solicitud de ingreso | Medidas precontractuales a solicitud del titular (13 c) | Contratista |
| Contrato, remuneración, jornada | Contrato (13 c) y obligación legal laboral (13 b) | Contratista |
| Cotizaciones y previsión | Obligación legal (13 b) | Contratista |
| Verificación del mandante | Facultad legal (13 b) y, subsidiariamente, interés legítimo (13 d) | Constructora |
| Control diario de asistencia | Contrato y obligación legal de registro: a confirmar con la ficha laboral | Quien opere el sistema |
| Firma electrónica | **Consentimiento** | Contratista |
| Bitácora | Interés legítimo en acreditar lo ocurrido (13 d): a confirmar | Constructora y contratista |

## Excepciones y zonas grises
- Lectura A: el aviso como acuse de lectura. Riesgo: la casilla no prueba que el trabajador entendió.
- Lectura B: el aviso como "consentimiento". Riesgo: se confunde la base con consentimiento y el trabajador creería poder detener, revocando, un tratamiento que la ley o el contrato imponen; además, un consentimiento innecesario se presume no libre (art. 12).
- Hoy, si ninguna ley autoriza un tratamiento, hace falta autorización "por escrito" (art. 4 antiguo). Si una aceptación en pantalla cumple "por escrito" depende de la ficha de firma electrónica: **sin verificar aquí**.
- Si el contratista abre el enlace por el trabajador, **quien acepta no puede ser el contratista** salvo mandato expreso (art. 12). Propuesta: firma en papel.
- El trabajador no es parte del contrato marco: el aviso no se apoya en una cláusula de ese contrato.

## Qué debe decir la plataforma
Tarjeta 1, "Cómo usamos sus datos": acuse de información, casilla "Leí esta información". Tarjeta 2, "Firmar desde el teléfono": opcional, con la alternativa en papel visible. Textos completos en `contenido/legal/textos-app/` y en DAT3, recortados a lo implementado.

## Qué debe hacer el agente
No enviar nada a firma electrónica sin la aceptación de la tarjeta 2 registrada. No presentar la tarjeta 1 como consentimiento. Si el trabajador rechaza la firma electrónica, ofrecer papel sin insistir.

## Riesgo de afirmarlo mal
Quien use la plataforma no podría acreditar la licitud (art. 3 a y 12 del texto nuevo) si la base real se disfraza de consentimiento; el trabajador creería tener un poder de revocación que no tiene sobre el tratamiento laboral.

## Lo que no se pudo verificar
- Art. 13 del texto nuevo: citado como lo leyó DAT3, no releído hoy.
- Si una aceptación en pantalla cumple "por escrito".
- Qué base exacta autoriza el control diario de asistencia por el mandante.

## Relacionado
DAT3, EST3, EST6. Repo: `app/trabajador/bienvenida/page.tsx`, `app/trabajador/firmar/page.tsx`, `prisma/schema.prisma` (`Consentimiento`), `contenido/legal/textos-app/consentimiento-firma-electronica.md`.

---

# EST3 · Deber de información y transparencia

**Estado:** VERIFICADA EN LEYCHILE, PENDIENTE DE CONFIRMACIÓN
**Auditoría:** SIN AUDITAR (2026-12-19)
**Consulta a LeyChile:** 19 de diciembre de 2026 (hora no registrada)
**Origen del punto:** auditoría de la ficha 07 (hallazgo alto 2); `contenido/legal/textos-app/bienvenida-trabajador.md`.

## Pregunta
¿Qué debe informarse al trabajador y qué debe estar publicado, y qué promete hoy la plataforma de más?

## Respuesta propuesta
Aviso en dos capas: una pantalla corta con lo esencial y una política completa, pública, con fecha y versión, que cubra los puntos del art. 14 ter. Cada frase de la pantalla debe ser verdadera en el código de ese día; si no lo es, se corrige el texto o se construye la función.
[POR CONFIRMAR CON EL ABOGADO]

## Comparación

| | Exigible hoy | Estándar de diseño desde 2027-10-15 | Qué hace la plataforma | Estado de la plataforma hoy según el código |
|---|---|---|---|---|
| Regla | Art. 4 antiguo, incisos 1 y 2: el titular que autoriza "debe ser debidamente informado respecto del propósito del almacenamiento de sus datos personales y su posible comunicación al público". No hay en los arts. leídos un catálogo de contenidos del aviso | Art. 3 g: entregar "toda la información necesaria para el ejercicio de los derechos", con políticas y prácticas "permanentemente accesibles". Art. 14 ter: mantener a disposición del público, entre otros: política con "fecha y versión"; identificación del responsable y de su contacto; categorías de datos, destinatarios, finalidades y "base de legitimidad" (y el interés legítimo invocado); política de seguridad; derechos y reclamo ante la Agencia; transferencia a terceros países; "el período durante el que se conservarán"; fuente de los datos; derecho a retirar el consentimiento; "decisiones automatizadas ... información significativa sobre la lógica aplicada" | Política pública versionada más aviso corto en la pantalla de bienvenida, con enlace. Incluye: quién es responsable (contratista) y quién recibe qué (constructora); que un modelo de lenguaje de un tercero procesa los documentos y dónde; qué se guarda y por cuánto tiempo; cómo pedir revisión de una propuesta del agente | El texto de bienvenida promete "no le pedimos certificado" y "ya lo retiramos" (no hay borrado ni bloqueo en la subida), "recibe solo lo que necesita" (el mandante ve el legajo completo), omite la transferencia al proveedor del modelo y el registro de IP, y "una persona revisará cualquier propuesta" no tiene dueño ni plazo (auditoría, ficha 07) |

## Excepciones y zonas grises
- Lectura A: el art. 14 ter pide información al público en general y no un aviso individual. Riesgo: se publica la política y el trabajador nunca la ve. Lectura B (adoptada): la política pública cumple el art. 14 ter y el aviso corto cumple el art. 3 g frente al titular.
- Quién publica la política: cada responsable (contratista, constructora). La plataforma, como encargada, entrega el texto base. Ver EST6.

## Qué debe decir la plataforma
Frases verificables, por ejemplo: "Su empleador es [contratista]. Un programa de computación lee sus documentos para proponer si calzan; una persona decide. Los documentos se procesan con un servicio de un tercero, en el extranjero. Guardamos sus datos hasta [plazo]. Puede pedir ver sus datos o que una persona revise una propuesta." Se activa cada frase solo cuando el código la cumple. [propuesta]

## Qué debe hacer el agente
No afirmar a un usuario que algo "se borra", "no se guarda" o "una persona revisará" si la plataforma no lo implementa. Ante la duda, derivar.

## Riesgo de afirmarlo mal
Un aviso que promete lo que no se cumple es peor que uno sobrio: engaña al trabajador y deja a quien lo usa con una prueba en su contra.

## Lo que no se pudo verificar
- Si hoy existe un deber de aviso más allá del art. 4 antiguo (por ejemplo, para el registro de IP).
- Contenido de las instrucciones de la Agencia sobre el aviso (no existen aún o no se buscaron).

## Relacionado
DAT3, EST2, EST4, EST7. Repo: `contenido/legal/textos-app/bienvenida-trabajador.md`, `contenido/legal/textos-app/aviso-legal.md`, `app/trabajador/bienvenida/page.tsx`.

---

# EST4 · Decisiones automatizadas y revisión humana demostrable

**Estado:** VERIFICADA EN LEYCHILE, PENDIENTE DE CONFIRMACIÓN
**Auditoría:** SIN AUDITAR (2026-12-19)
**Consulta a LeyChile:** 19 de diciembre de 2026 (hora no registrada)
**Origen del punto:** DAT5; auditoría de la ficha 07 (hallazgo alto 1); `agente/instrucciones/00-rol-y-limites.md`.

## Pregunta
¿El veredicto del agente es una decisión automatizada, y qué hace falta para que "una persona decide" sea demostrable?

## Respuesta propuesta
Tratar el veredicto como decisión "basada en el tratamiento automatizado" aunque una persona firme. La frase "el agente propone, una persona decide" **sobrepromete** hoy: el agente hace solo el veredicto y las solicitudes de corrección; solo el ingreso es humano. Para que sea demostrable: explicación, revisión efectiva registrada, **motivo obligatorio al discrepar** y **medición de la aprobación sin cambios**.
[POR CONFIRMAR CON EL ABOGADO]

## Comparación

| | Exigible hoy | Estándar de diseño desde 2027-10-15 | Qué hace la plataforma | Estado de la plataforma hoy según el código |
|---|---|---|---|---|
| Regla | El texto antiguo leído no regula la decisión automatizada en general (el art. 9 inc. 3 se limita a evaluaciones de riesgo comercial, no aplica). Sin verificar si otra norma vigente lo hace. Exposición indirecta: art. 9 antiguo (datos exactos y que respondan "con veracidad a la situación real del titular") y la realidad sobre papel laboral | Art. 8 bis: derecho "a no ser objeto de decisiones basadas en el tratamiento automatizado ... que produzca efectos jurídicos en él o le afecte significativamente". Excepciones (contrato, consentimiento, ley), pero "en todos los casos" el responsable debe asegurar "el derecho a obtener una explicación, a la intervención humana, a expresar su punto de vista y a solicitar la revisión de la decisión". El texto dice "basadas en", sin exigir que sean exclusivas. Art. 5 f: acceso a "información significativa sobre la lógica aplicada". Art. 14 ter l: informarla. Art. 15 ter a: evaluación de impacto si hay decisiones automatizadas con efectos jurídicos significativos | (1) La pantalla de la persona muestra primero el documento y la cita; el veredicto se despliega al abrirlos, o se registra si los abrió antes de aprobar. (2) Si discrepa del agente, motivo obligatorio (lista corta más texto libre). (3) Se mide por persona y por obra: porcentaje de aprobaciones sin cambios y tiempo hasta aprobar; sobre un umbral [a definir con el abogado] se alerta y se revisa una muestra. (4) Cada veredicto lleva su explicación en una frase y la ruta "pedir revisión de una persona". (5) El trabajador puede pedir esa revisión desde "Mis días" | La bandeja muestra el veredicto ya puesto (sesgo de anclaje). No hay motivo obligatorio al discrepar ni medición de aprobación sin cambios. `Correccion` registra el cambio de un veredicto por una persona. La bitácora registra la aprobación, no qué vio la persona (DAT5 y auditoría) |

## Excepciones y zonas grises
- ¿Es el veredicto una decisión que "afecta significativamente"? Lectura A: no, el agente solo propone. Riesgo: si la persona aprueba sin revisar, es de hecho automatizada. Lectura B (adoptada): sí, porque condiciona el ingreso a la obra y el pago del mes. Riesgo: más deberes, de bajo costo.
- Medir la aprobación sin cambios es un dato sobre el desempeño de un trabajador de la constructora (el administrativo): es también un tratamiento de datos de esa persona y debe informársele. Zona gris: cómo usar la métrica sin convertirla en evaluación de personal. Propuesta: usarla para calibrar el agente y la muestra de control, no para evaluar personas.
- Para el art. 8 bis, la excepción por contrato (letra a) puede cubrir el veredicto frente al contratista; frente al trabajador, que no es parte del contrato marco, es más débil.

## Qué debe decir la plataforma
Al administrador: "Propuesta del agente, con su cita. La decisión es suya." Al trabajador, en "Mis días": "Si un día no calza, dígalo. Una persona lo revisará en [plazo]." No usar la segunda frase hasta que el plazo y el dueño existan. Reemplazar "el agente propone, una persona decide" por "el agente propone; la decisión de ingreso la toma una persona y queda registrado que la revisó". [propuesta]

## Qué debe hacer el agente
Entregar cada veredicto con cita y explicación corta. No decidir nada que condicione a un trabajador sin que pase por una persona. Registrar qué abrió la persona antes de decidir.

## Riesgo de afirmarlo mal
Frente a un reclamo, "el agente solo propone" no se sostiene si la bitácora no muestra revisión real, y la tasa de aprobación sin cambios será la primera prueba en contra.

## Lo que no se pudo verificar
- Si existe hoy una norma específica sobre decisiones automatizadas en el ámbito laboral.
- Qué umbral de aprobación sin cambios es razonable (decisión del abogado y del equipo).

## Relacionado
DAT5, EST9, EST10. Repo: `lib/correcciones/index.ts`, `prisma/schema.prisma` (`Correccion`, `Bitacora`), `agente/instrucciones/00-rol-y-limites.md`.

---

# EST5 · Datos de condenas y certificado de antecedentes

**Estado:** VERIFICADA EN LEYCHILE, PENDIENTE DE CONFIRMACIÓN (la parte laboral y de la DT viene de HAB4 y no se releyó)
**Auditoría:** SIN AUDITAR (2026-12-19). La auditoría dio "NO APRUEBA" a DAT6; esta ficha la reemplaza en la columna de diseño.
**Consulta a LeyChile:** 19 de diciembre de 2026 (hora no registrada)
**Origen del punto:** DAT6, HAB4; `agente/instrucciones/00-rol-y-limites.md`.

## Pregunta
¿Qué dice la ley hoy y desde 2027 sobre los antecedentes penales, y cómo debe bloquearse el certificado en la plataforma?

## Respuesta propuesta
Hoy no hay una regla que prohíba expresamente a un particular recibir el certificado, pero hay exposición real: la Dirección del Trabajo considera que exigirlo, por regla general, no se ajusta a derecho (HAB4), y guardarlo es tratamiento sin finalidad. Desde 2027, el art. 25 reserva el tratamiento de datos de condenas a organismos públicos y su confidencialidad es infracción gravísima. En ambos regímenes el diseño es el mismo: **el archivo no entra a la plataforma, no se envía al modelo y se elimina**.
[POR CONFIRMAR CON EL ABOGADO]

## Comparación

| | Exigible hoy | Estándar de diseño desde 2027-10-15 | Qué hace la plataforma | Estado de la plataforma hoy según el código |
|---|---|---|---|---|
| Regla | Texto antiguo: los antecedentes penales no figuran en la lista de datos sensibles, cuya definición es abierta ("tales como", art. 2 g, leído en HAB4). Art. 21 antiguo: solo obliga a organismos públicos a no comunicar condenas prescritas (leído en HAB4, no releído). Art. 4 antiguo: sin ley que autorice, hace falta autorización informada y escrita. Código del Trabajo art. 2: actos de discriminación (leído en HAB4). DT Ord. 628/2017: por regla general el empleador no puede exigir el certificado; solo cuando es "absolutamente indispensable". DT Ord. 541/24: no considerar antecedentes penales salvo que sean parte de la idoneidad (leídos en HAB4, no releídos; reconsideración no verificada) | Art. 25: los datos relativos a infracciones penales, civiles, administrativas y disciplinarias "sólo pueden ser tratados por los organismos públicos para el cumplimiento de sus funciones legales"; los penales "revisten carácter reservado". Art. 34 quáter d: vulnerar el secreto sobre datos sensibles y de infracciones "penales, civiles, administrativas y disciplinarias" es infracción gravísima. Art. 34 ter a: tratar sin fundamento legal es grave. Art. 35: multa hasta 10.000 UTM (graves) y hasta 20.000 UTM (gravísimas) | Cuatro capas: (1) el formulario de carga no ofrece el tipo "certificado de antecedentes"; (2) clasificación **local** del archivo antes de guardarlo y antes del modelo; (3) rechazo y eliminación en la misma subida; (4) cuarentena sin acceso para lo dudoso, con decisión de una persona en un plazo corto y eliminación después. Bitácora: solo el hecho, sin contenido | `sonAntecedentes` y `contieneFrase` buscan palabras completas en el nombre del archivo y fallan con "CertificadoAntecedentes", "antecedente" o "IMG_001.jpg"; el archivo queda en el almacén y el modelo ya lo recibió. `app/` no bloquea la subida (DAT6 y auditoría) |

## Diseño propuesto, paso a paso

1. **Antes de guardar.** La subida pasa por un filtro local que no usa el modelo: extrae el texto de la primera página (PDF con texto) o hace OCR local (imagen o escaneo) y busca marcas propias del certificado (nombre del documento, organismo emisor, folio). Se trabaja en memoria y no se persiste.
2. **Si coincide.** Se rechaza: el archivo no se guarda, no llega al modelo y el contratista ve un mensaje. La bitácora registra "documento no requerido, rechazado" con fecha y usuario, sin contenido ni nombre del trabajador.
3. **Si no hay certeza.** Cuarentena: el archivo se guarda cifrado, sin visibilidad para el mandante ni para el agente, y una persona lo clasifica en un plazo corto [a definir]. Si es el certificado, se elimina; si no, se libera.
4. **Si se detecta después de leído.** Se elimina el archivo, se descartan los campos extraídos y se registra el hecho.
5. **Lo que no se hace:** clasificar con el modelo de lenguaje (sería enviarle el dato que se quiere evitar) ni confiar en el nombre del archivo.

## Excepciones y zonas grises
- Lectura A del art. 25: solo regula a los organismos públicos y deja al particular bajo las reglas generales (3 c, 13, 34 ter a). Lectura B: la frase "sólo pueden ser tratados por los organismos públicos" habilita únicamente a ellos, de modo que un particular no tendría base. Ambas conducen al mismo diseño. Riesgo de A: creer que un particular puede conservarlo si el trabajador lo entrega. Riesgo de B: afirmar como regla cierta una lectura que el texto no desarrolla. **Antes de afirmar a un tercero que "la ley lo prohíbe", decide el abogado.**
- Identificar el certificado exige leer su primera página: es un tratamiento mínimo y transitorio. HAB4 pide que una persona decida si ese paso es aceptable. Sin ese paso no hay bloqueo posible.
- Hay cargos para los que una norma podría exigir la ausencia de antecedentes (trabajo con menores, guardias, cargos de fondos): **sin verificar**. Si se exige, lo gestiona una persona fuera de la plataforma.
- El trabajador que entrega el certificado "voluntariamente" no resuelve el problema: en una relación de subordinación el consentimiento es frágil y, desde 2027, se presume no libre cuando no es necesario (art. 12).

## Qué debe decir la plataforma
Al contratista, al rechazar: "No necesitamos este documento y no lo guardamos. No hace falta que lo suba." No decir "ya lo retiramos" ni "no se guarda nada" hasta que los pasos 1 a 3 existan. Al administrador: "Se pidió un certificado de antecedentes. No es parte del legajo de esta obra. Lo decide una persona, caso a caso." [propuesta]

## Qué debe hacer el agente
Nunca abrir ni enviar al modelo un archivo que no haya pasado el filtro local. Si detecta uno, avisar al administrador y no usarlo. Registrar solo el hecho.

## Riesgo de afirmarlo mal
Perjudica al trabajador (exposición de un dato reservado, riesgo de discriminación) y a quien use la plataforma (hoy, reclamo por discriminación; desde 2027, infracción grave o gravísima). "No guarda nada" es hoy una afirmación falsa.

## Lo que no se pudo verificar
- Art. 21 y 2 g del texto antiguo y los dictámenes de la DT: citados como los leyó HAB4, no releídos.
- Si existe alguna ley que habilite a un particular a exigir el certificado para cargos concretos.
- Si los dictámenes de la DT fueron reconsiderados.
- Cómo interpretará la Agencia el art. 25 frente a particulares (no hay instrucciones aún).

## Relacionado
DAT6, HAB4, EST1, EST8. Repo: `agente/resguardo.ts`, `agente/lecturas.ts`, `lib/reglas/texto.ts`, `app/contratista/cargar`, `contenido/obra/situaciones/07-certificado-de-antecedentes.md`.

---

# EST6 · Roles: responsable, encargado y subencargado; transferencia internacional

**Estado:** PROPUESTA (los roles dependen del contrato real que se firme)
**Auditoría:** SIN AUDITAR (2026-12-19)
**Consulta a LeyChile:** 19 de diciembre de 2026 (hora no registrada)
**Origen del punto:** DAT5; auditoría de la ficha 07 (hallazgo alto 4).

## Pregunta
¿Quién es responsable, quién encargado y quién subencargado, y qué exige la transferencia de los documentos al proveedor del modelo?

## Respuesta propuesta
El contratista es responsable de los datos de sus trabajadores; la constructora, de lo que trata para verificar; la plataforma es **encargada** de quien la contrate; el proveedor del modelo es **subencargado**, con autorización específica y por escrito, y la transferencia a su servidor en el extranjero necesita amparo. Hoy no hay contrato de encargo ni cadena de subencargo. La plataforma **no usa datos para fines propios** (ni para mejorar el agente) sin una aceptación aparte.
[POR CONFIRMAR CON EL ABOGADO]

## Comparación

| | Exigible hoy | Estándar de diseño desde 2027-10-15 | Qué hace la plataforma | Estado de la plataforma hoy según el código |
|---|---|---|---|---|
| Regla | Art. 11 antiguo: "El responsable de los registros o bases donde se almacenen datos personales ... deberá cuidar de ellos con la debida diligencia, haciéndose responsable de los daños". Art. 7 antiguo: quienes trabajan en el tratamiento, en organismos públicos y privados, deben guardar secreto, sin límite de tiempo. El texto antiguo no regula la transferencia internacional en los arts. leídos. Arts. 5 y 8 antiguos (mandatario): sin verificar | Art. 15 bis: el encargado trata "conforme al encargo y a las instrucciones", sin objeto distinto ni cesión no autorizada; si lo hace, "se le considerará como responsable de datos para todos los efectos legales" y responde "solidariamente con el responsable de datos por los daños". El contrato fija objeto, duración, finalidad, tipo de datos, categorías de titulares y derechos y obligaciones. "No podrá delegar ... salvo que conste una autorización específica y por escrito"; el encargado que delega "continuará siendo solidariamente responsable". Debe cumplir los arts. 14 bis y 14 quinquies y reportar vulneraciones al responsable. Concluido el servicio, los datos "deben ser suprimidos o devueltos". Art. 27: transferencia internacional lícita a país de nivel adecuado, con cláusulas contractuales u otros instrumentos con garantías adecuadas, o con un modelo de cumplimiento. Art. 34 ter m: transferir en contravención es grave | (1) Contrato de encargo (borrador de la plataforma, tipo adhesión) con el contenido del 15 bis. (2) Autorización específica y por escrito del responsable para el subencargado, con su nombre, su país y su finalidad. (3) Instrumento de garantías con el proveedor del modelo (art. 27 b); evaluar la resolución exenta 202503748 sobre cláusulas modelo (contenido sin verificar). (4) Sin uso propio: ninguna finalidad de la plataforma sobre los datos de los trabajadores. (5) Al terminar el servicio, devolución o supresión. (6) Nivel de protección y retención del proveedor: verificar sus condiciones contractuales antes del primer piloto real | Hay envío del documento completo al modelo por la API del proveedor (`agente/lector.ts`). No hay contrato de encargo ni cadena de subencargo. En la demo los datos son inventados, no hay transferencia de datos reales (DAT5) |

## Quién es quién (propuesta)

| Actor | Rol propuesto | Qué trata |
|---|---|---|
| Contratista | Responsable | Solicitud, contrato, remuneración, jornada, cotizaciones de sus trabajadores |
| Constructora (mandante) | Responsable | Datos que trata para verificar el cumplimiento y el control de acceso a la obra |
| Plataforma NAZCA | Encargada (de cada responsable) | Lectura, cruce, bitácora y almacenamiento por encargo |
| Proveedor del modelo | Subencargado, en el extranjero | Procesamiento de documentos enviados por la API |

## Excepciones y zonas grises
- Lectura A: la plataforma es encargada de la constructora, que es quien la contrata. Lectura B: la plataforma es encargada de dos responsables (constructora y contratista), uno de los cuales no la contrata. Riesgo de A: el contratista, responsable de los datos de sus trabajadores, no tendría contrato de encargo con quien los trata, y la plataforma podría quedar como responsable por defecto. Riesgo de B: complejidad contractual y el problema de obligar a quien no firma (la ficha 08 señala que el contrato marco no obliga a contratistas ni trabajadores que no firman). Propuesta: adhesión del contratista a los términos de la plataforma en su primer ingreso, con contenido del 15 bis.
- **Corresponsabilidad** entre contratista y constructora sobre los datos que la constructora ve: la figura y la comunicación entre responsables no se verificó.
- Si la plataforma usa datos para mejorar el agente, pasa a ser responsable por esa finalidad (15 bis inc. 2). Propuesta: prohibido por diseño en el piloto.

## Qué debe decir la plataforma
En el aviso: "Su empleador es [contratista]. La plataforma trata sus datos por encargo de su empleador y de la constructora. Para leer sus documentos usamos un servicio de [proveedor], en [país]." [propuesta, a completar al firmar]

## Qué debe hacer el agente
No enviar al modelo datos que la ficha de la etapa no autoriza. No usar datos de una obra para otra. Ante una solicitud de datos de un tercero, derivar al responsable.

## Riesgo de afirmarlo mal
Si la plataforma se declara solo "encargada" y trata datos para sus propios fines, responde como responsable y, solidariamente, por los daños (15 bis inc. 2). Un contrato de encargo ausente es un incumplimiento visible en la primera auditoría de un cliente.

## Lo que no se pudo verificar
- Art. 28 (niveles adecuados y garantías), 14 bis (secreto) y 14 septies (diferenciación de estándares): no leídos hoy.
- Condiciones del proveedor del modelo sobre retención y uso de datos, y país de procesamiento.
- Contenido de la resolución exenta 202503748 y de otros reglamentos.
- Arts. 2 n y 2 x (definiciones): citados como los leyó DAT5.

## Relacionado
DAT5, EST3, EST8, ficha 08. Repo: `agente/lector.ts`, `contenido/legal/normas/08-contrato-marco-y-alcance-de-la-plataforma.md`.

---

# EST7 · Conservación y eliminación de carpetas cerradas

**Estado:** PROPUESTA (el plazo máximo no se verificó)
**Auditoría:** SIN AUDITAR (2026-12-19)
**Consulta a LeyChile:** 19 de diciembre de 2026 (hora no registrada)
**Origen del punto:** DAT5; `agente/instrucciones/10-cierre.md` ("No borra nada de una carpeta cerrada").

## Pregunta
¿Cuánto tiempo puede conservarse la carpeta de un trabajador o de una obra cerrada y cómo se elimina?

## Respuesta propuesta
"No borra nada" no se sostiene como regla permanente. Se conserva mientras exista una razón (obligación, defensa frente a un reclamo) y después se suprime o se anonimiza, con autorización de una persona y constancia sin contenido. Plazos por clase de dato, propuestos, a fijar por el abogado.
[POR CONFIRMAR CON EL ABOGADO]

## Comparación

| | Exigible hoy | Estándar de diseño desde 2027-10-15 | Qué hace la plataforma | Estado de la plataforma hoy según el código |
|---|---|---|---|---|
| Regla | Art. 6 antiguo: los datos "deberán ser eliminados o cancelados cuando su almacenamiento carezca de fundamento legal o cuando hayan caducado", "sin necesidad de requerimiento del titular". Art. 12 antiguo: el titular puede exigir la eliminación si el almacenamiento carece de fundamento legal o están caducos. Código del Trabajo art. 510: derechos prescriben en dos años desde que se hicieron exigibles; las acciones de los contratos, en seis meses desde el término de los servicios. Código Tributario art. 17: documentación contable se conserva "mientras esté pendiente el plazo que tiene el Servicio para la revisión de las declaraciones". DT Ord. 2927/58: datos de asistencia digital no previstos en el art. 10 del Código del Trabajo se destruyen entre 90 y 120 días desde el término (leído en DAT4; aplica al sistema de asistencia, no necesariamente a la plataforma) | Art. 3 c: los datos se conservan "sólo por el período de tiempo que sea necesario para cumplir con los fines del tratamiento, luego de lo cual deben ser suprimidos o anonimizados"; un plazo mayor "requiere autorización legal o consentimiento". Art. 7 d y 7 e: supresión de datos "caducos" o por obligación legal; no procede si el tratamiento es necesario para una obligación legal, un contrato o "la formulación, ejercicio o defensa de una reclamación administrativa o judicial" (7 ii y vi). Art. 14 ter i: informar el período de conservación. Art. 15 bis: el encargado, concluido el servicio, suprime o devuelve | Tabla de plazos por clase de dato (siguiente). Un trabajo programado propone cada mes qué carpetas cumplieron el plazo; una persona autoriza; la plataforma elimina o anonimiza y registra el hecho sin contenido | `10-cierre.md` dice que no se borra nada de una carpeta cerrada. No hay eliminación ni anonimización programada |

**Plazos propuestos** (ninguno es plazo legal verificado, salvo donde se indica)

| Dato | Plazo propuesto | Base |
|---|---|---|
| Solicitud no aceptada | 30 días desde el rechazo o vencimiento | Práctica propuesta; art. 14 d (suprimir lo precontractual) |
| Imagen de la cédula | Hasta que el contratista acepte o rechace | Art. 3 c |
| Datos de contratación (AFP, salud) | Hasta el término del contrato | Art. 3 c |
| Certificado de antecedentes | Cero (no entra) | EST5 |
| Legajo, cotizaciones y expediente de cierre | **[POR DEFINIR]**: candidato, el plazo de prescripción de los derechos laborales del art. 510 contado desde el término de los servicios, más un margen | CT 510; el plazo de la responsabilidad del mandante frente al trabajador y el plazo del SII no se verificaron |
| Bitácora | Se conserva el hecho; se anonimizan los identificadores cuando vence el plazo del expediente | Ver EST8 |

## Excepciones y zonas grises
- Lectura A: conservar el expediente completo de por vida como defensa. Riesgo: infringe el art. 3 c nuevo (plazo mayor exige autorización legal o consentimiento) y ya hoy el art. 6 antiguo (sin fundamento legal, se elimina). Lectura B (adoptada): plazo ligado a la prescripción, con eliminación posterior.
- Tensión entre bitácora inalterable (EST8) y supresión: se resuelve guardando en la bitácora identificadores seudonimizados y reemplazándolos al vencer el plazo, no borrando el hecho. Es una propuesta técnica, a revisar.
- Si hay un reclamo judicial o administrativo pendiente, el plazo se suspende (7 vi).

## Qué debe decir la plataforma
"Conservamos su carpeta hasta [plazo]. Después, una persona autoriza su eliminación." Solo cuando el trabajo de eliminación exista. [propuesta]

## Qué debe hacer el agente
No cerrar una carpeta con un reclamo abierto. Al cerrar, fijar la fecha de eliminación. No borrar por sí mismo: proponer.

## Riesgo de afirmarlo mal
Un plazo demasiado corto deja al mandante o al contratista sin prueba ante una demanda tardía; uno demasiado largo es un tratamiento sin base. Decir "se elimina" sin que ocurra es una afirmación falsa.

## Lo que no se pudo verificar
- Plazo de revisión del SII (art. 200 del Código Tributario, no leído).
- Plazo de prescripción de la responsabilidad del mandante por el art. 183-B y siguientes del Código del Trabajo.
- Si la DT reconsideró el Ord. 2927/58.
- Qué otras normas laborales y previsionales fijan guarda mínima de documentos.

## Relacionado
DAT5, EST1, EST8, EST9. Repo: `agente/instrucciones/10-cierre.md`.

---

# EST8 · Seguridad, brechas y registro inalterable de bitácora

**Estado:** VERIFICADA EN LEYCHILE, PENDIENTE DE CONFIRMACIÓN (la parte técnica es propuesta)
**Auditoría:** SIN AUDITAR (2026-12-19)
**Consulta a LeyChile:** 19 de diciembre de 2026 (hora no registrada)
**Origen del punto:** DAT5; auditoría (hallazgo de código sobre la bitácora y `avisarAlEmpleador`; ficha 08).

## Pregunta
¿Qué seguridad exige hoy y desde 2027 la ley, qué hacer ante una brecha y cómo debe ser la bitácora?

## Respuesta propuesta
Diseñar con el art. 14 quinquies de 2027: medidas acordes al riesgo, y poder **acreditarlas**. Tener un protocolo de brechas con registro, aviso a la Agencia y, si hay datos sensibles, económicos o bancarios, aviso al titular. La bitácora debe ser de solo agregar, encadenada, y sin datos personales innecesarios; sirve para demostrar medidas y trazabilidad, no como prueba a favor del mandante.
[POR CONFIRMAR CON EL ABOGADO]

## Comparación

| | Exigible hoy | Estándar de diseño desde 2027-10-15 | Qué hace la plataforma | Estado de la plataforma hoy según el código |
|---|---|---|---|---|
| Regla | Art. 11 antiguo: cuidar los datos "con la debida diligencia", responsable de los daños. Art. 7 antiguo: secreto. No hay en los arts. leídos un deber de reportar brechas. Otras normas de ciberseguridad (por ejemplo, Ley 21.663): sin verificar | Art. 14 quinquies: medidas para la "confidencialidad, integridad, disponibilidad y resiliencia"; ejemplos: "seudonimización y el cifrado", capacidad de restaurar, "verificación, evaluación y valoración regulares"; "corresponderá al responsable acreditar la existencia y el funcionamiento de las medidas". Art. 14 sexies: reportar a la Agencia "por los medios más expeditos posibles y sin dilaciones indebidas" si hay "riesgo razonable"; registrar naturaleza, efectos, categorías, número de titulares y medidas; avisar a los titulares si son datos sensibles, de menores de catorce años o "de carácter económico, financiero, bancario o comercial". Art. 15 bis: el encargado reporta al responsable. Art. 34 ter j y k, 34 quáter f | (1) Cifrado en reposo y en tránsito; acceso por rol; registro de lecturas de documentos sensibles. (2) Bitácora de solo agregar: sin actualizar ni borrar a nivel de base de datos; cada registro incluye el hash del anterior; sellado diario. (3) Sin datos personales innecesarios en la bitácora (identificadores, no contenido). (4) Protocolo de brechas: detección, registro, aviso al responsable de inmediato [plazo interno a definir], apoyo para el aviso a la Agencia y a los titulares. (5) Prueba periódica de restauración | La bitácora es mutable. `avisarAlEmpleador` sobrescribe con `upsert`. Los textos que dicen "deja constancia" prometen de más (auditoría, hallazgo de código). No hay protocolo de brechas escrito |

## Excepciones y zonas grises
- La auditoría civil señala que los registros del propio mandante hacen fe solo en su contra (CC 1704) y valen como presunción (CC 1712; CPC 426): la bitácora no prueba a favor del mandante. Su valor legal de 2027 es acreditar las medidas de seguridad (14 quinquies inc. final), no probar hechos laborales contra un trabajador. No afirmar lo segundo.
- Registrar IP es tratamiento de datos personales y debe informarse (EST3).
- Quién reporta la brecha: el responsable (contratista, constructora); la plataforma, como encargada, avisa a los responsables. El plazo "sin dilaciones indebidas" no tiene número en el texto leído.

## Qué debe decir la plataforma
"La plataforma registra cada acción con fecha y quién la hizo. Los registros no se pueden modificar." Solo cuando sea cierto. [propuesta]

## Qué debe hacer el agente
No modificar un registro: agregar uno nuevo que lo corrija. Si detecta una exposición, avisar a una persona de inmediato.

## Riesgo de afirmarlo mal
Prometer registros inalterables sobre una tabla editable es una afirmación falsa que se desmorona en la primera pericia. Una brecha sin protocolo agrava la responsabilidad.

## Lo que no se pudo verificar
- Art. 14 bis (secreto) y 14 septies (estándares diferenciados): no leídos.
- Si otra norma vigente hoy obliga a reportar incidentes a una persona o sector concreto.
- Plazo máximo para el aviso a la Agencia (reglamentos o instrucciones).

## Relacionado
DAT5, EST4, EST7. Repo: `prisma/schema.prisma` (`Bitacora`), `app/agente/bitacora/route.ts`, `app/trabajador/acciones.ts`.

---

# EST9 · Derechos del titular y cómo se ejercen en "Mis días" y en la carpeta del trabajador

**Estado:** VERIFICADA EN LEYCHILE, PENDIENTE DE CONFIRMACIÓN
**Auditoría:** SIN AUDITAR (2026-12-19)
**Consulta a LeyChile:** 19 de diciembre de 2026 (hora no registrada)
**Origen del punto:** DAT5; `CLAUDE.md` sección 11.2 (Mis días).

## Pregunta
¿Qué derechos tiene el trabajador sobre sus datos y cómo los ejerce en la plataforma?

## Respuesta propuesta
"Confirmo" y "No calza" de "Mis días" ya son el principio de calidad en uso. Hay que convertirlos en un canal de derechos: cada "no calza" y cada solicitud abre un caso con folio, acuse inmediato, responsable asignado y plazo. La carpeta del trabajador muestra sus datos y ofrece los pedidos de acceso, corrección, eliminación, oposición y revisión humana.
[POR CONFIRMAR CON EL ABOGADO]

## Comparación

| | Exigible hoy | Estándar de diseño desde 2027-10-15 | Qué hace la plataforma | Estado de la plataforma hoy según el código |
|---|---|---|---|---|
| Regla | Art. 12 antiguo: exigir información sobre sus datos, su procedencia y destinatario, el propósito y a quién se transmiten regularmente; modificarlos si son "erróneos, inexactos, equívocos o incompletos"; eliminarlos si carecen de fundamento legal o están caducos; gratuito, con copia del registro alterado. Art. 6 antiguo: modificar o eliminar "sin necesidad de requerimiento del titular". Art. 16 antiguo: si el responsable "no se pronunciare ... dentro de dos días hábiles, o la denegare", el titular puede recurrir al juez de letras en lo civil; multa de una a diez UTM al acogerse | Art. 5 acceso (datos, origen, finalidad, destinatarios, plazo, lógica de decisiones automatizadas); art. 6 rectificación (comunicar a quienes se cedieron); art. 7 supresión, con excepciones de obligación legal, contrato y defensa judicial; oposición (art. 8, no leído hoy) y portabilidad. Art. 11: solicitud por correo, formulario o "medio electrónico equivalente"; acuso de recibo; respuesta "a más tardar dentro de los treinta días corridos", prorrogable una vez por treinta; si deniega, fundar e indicar el reclamo ante la Agencia (treinta días hábiles); **bloqueo temporal** a solicitud fundada, con respuesta en dos días hábiles; guardar respaldo de la respuesta. Art. 34 ter e: obstaculizar los derechos es infracción grave; 34 quáter i: incumplir una resolución de la Agencia sobre ellos es gravísima | (1) "Mis datos" muestra lo que se tiene del trabajador, su origen y para qué. (2) Botones: ver y descargar mis datos, pedir corrección, pedir eliminación (explicando cuándo no procede), oponerme, pedir revisión de una persona. (3) Cada solicitud genera folio, acuse inmediato por la propia aplicación y plazo interno de respuesta de **dos días hábiles para pronunciarse** (calzar con el art. 16 antiguo) y resolución en el plazo legal de 2027. (4) La solicitud se enruta al responsable del dato (contratista o constructora) y la plataforma deja respaldo de la respuesta. (5) Solicitud de corrección sobre un día de asistencia: bloqueo del dato disputado mientras se resuelve, si el trabajador lo pide | "Confirmar" y "No calza" existen en `app/trabajador/dias/page.tsx`. `comentarioTrabajador` es libre y el mandante ve `registrosDia` de su obra (DAT5). No hay folio ni plazo ni dueño para el "no calza", ni pantalla de acceso a datos ni de eliminación |

## Excepciones y zonas grises
- Autenticación del titular: el art. 11 a exige autenticar "de acuerdo con los procedimientos ... que establezca la Agencia", que aún no existen. Propuesta: el enlace personal por teléfono basta para el piloto; revisar al conocer las reglas.
- Quién responde: el responsable del dato, no la plataforma. La plataforma recibe, enruta y guarda el respaldo.
- La supresión no procede si el dato es necesario para una obligación legal, un contrato o una defensa judicial (art. 7 ii y vi): el trabajador no podrá borrar su legajo laboral mientras corran los plazos de EST7. La pantalla debe explicarlo, no ocultarlo.
- El comentario libre del trabajador puede contener datos sensibles; el mandante debe ver solo "reclamado" y el motivo estructurado (DAT4).

## Qué debe decir la plataforma
En "Mis días": "Si un día no calza, dígalo. Su empleador y una persona lo revisan; le respondemos en [plazo]. Usted puede pedir ver cómo se registró ese día." Solo cuando exista el caso con dueño y plazo. [propuesta]

## Qué debe hacer el agente
Abrir un caso por cada "no calza", no cerrar la carpeta, no resolver la discrepancia por su cuenta y no usar el dato disputado para un veredicto mientras haya un bloqueo pedido.

## Riesgo de afirmarlo mal
Prometer "respuesta en 2 días" sin dueño es la forma más rápida de infringir: hoy da pie a un reclamo ante el juez civil (art. 16 antiguo) y desde 2027 a infracción grave (34 ter e).

## Lo que no se pudo verificar
- Arts. 8 (oposición) y de portabilidad del texto nuevo; art. 41 (reclamo ante la Agencia): no leídos.
- Si el art. 12 antiguo aplica a la plataforma como "banco de datos".
- Reglas de autenticación que fije la Agencia.

## Relacionado
DAT5, EST4, EST7. Repo: `app/trabajador/dias/page.tsx`, `app/trabajador/datos/page.tsx`, `app/trabajador/acciones.ts`, `lib/permisos/index.ts`.

---

# EST10 · Evaluación de impacto: si procede y cuándo

**Estado:** VERIFICADA EN LEYCHILE, PENDIENTE DE CONFIRMACIÓN
**Auditoría:** SIN AUDITAR (2026-12-19)
**Consulta a LeyChile:** 19 de diciembre de 2026 (hora no registrada)
**Origen del punto:** DAT5.

## Pregunta
¿La plataforma necesita una evaluación de impacto en protección de datos y cuándo debe estar hecha?

## Respuesta propuesta
Hoy no hay deber exigible. Desde el 15 de octubre de 2027, es probable que sí (art. 15 ter), sobre todo por el veredicto automatizado con efectos sobre el ingreso y el pago, y por el tratamiento de datos sensibles bajo excepción del consentimiento. Conviene hacerla antes del primer piloto con datos reales y entregarla como documento base a cada cliente. Cada responsable (constructora, contratista) debe hacer la suya; la plataforma entrega el insumo.
[POR CONFIRMAR CON EL ABOGADO]

## Comparación

| | Exigible hoy | Estándar de diseño desde 2027-10-15 | Qué hace la plataforma | Estado de la plataforma hoy según el código |
|---|---|---|---|---|
| Regla | El texto antiguo leído no prevé evaluación de impacto. Sin verificar si otra norma la exige | Art. 15 ter: cuando sea probable un "alto riesgo", evaluación "previo al inicio de las operaciones". "Siempre" en: (a) evaluación sistemática de aspectos personales basada en decisiones automatizadas con efectos jurídicos significativos; (b) tratamiento masivo o a gran escala; (c) observación sistemática de una zona de acceso público; (d) datos sensibles "en las hipótesis de excepción del consentimiento". Contenido mínimo: descripción, finalidad, necesidad y proporcionalidad, riesgos y medidas de mitigación; la Agencia publicará lista orientativa. Art. 34 quáter k: incumplirla es infracción **gravísima**, con multa de hasta 20.000 UTM (art. 35) | Documento de evaluación con ese contenido, anexo al contrato de encargo. Se hace antes de operar con datos reales; la demo con datos inventados no la requiere | No existe |

**Aplicación a la plataforma (lectura propuesta)**

| Supuesto del 15 ter | ¿Aplica? | Razón |
|---|---|---|
| (a) Decisiones automatizadas con efectos jurídicos significativos | Probable | El veredicto condiciona el ingreso y el cierre del mes (EST4). Zona gris: si el efecto es "significativo" |
| (b) Gran escala | Incierto | Depende del número de obras y trabajadores por cliente; no hay umbral en el texto leído |
| (c) Zona de acceso público | No | No hay monitoreo de espacios públicos |
| (d) Datos sensibles bajo excepción del consentimiento | Probable | Salud (examen de altura) y posible biometría (archivo de marcas) tratados "en el ámbito laboral" |

## Excepciones y zonas grises
- Lectura A: no procede en el piloto (poca escala, datos inventados). Riesgo: operar en octubre de 2027 sin evaluación si cae en (a) o (d) es infracción gravísima. Lectura B (adoptada): hacerla antes del primer uso real; el costo es bajo frente a la sanción.
- Quién debe hacerla: el "responsable". La plataforma, como encargada, la prepara para sus clientes y no puede sustituirlos.
- Consultar a la Agencia si resulta de alto riesgo (15 ter inc. final): decisión del responsable.

## Qué debe decir la plataforma
"No aplica" en pantallas. En materiales comerciales: "La plataforma incluye una evaluación de impacto base para sus clientes" solo cuando exista.

## Qué debe hacer el agente
Nada. Es un documento del área legal y de producto.

## Riesgo de afirmarlo mal
Decir "no necesita evaluación" por ser un piloto, y luego operar con datos reales en 2027 sin ella: infracción gravísima.

## Lo que no se pudo verificar
- Si la Agencia ya publicó la lista orientativa de tratamientos que requieren evaluación.
- El umbral de "gran escala".
- Reglamento del art. 26 y demás reglamentos.

## Relacionado
DAT5, EST4, EST6. Repo: `contenido/legal/` (el documento base de evaluación sería un nuevo archivo del área legal).

---

# Qué construir primero para que el estándar 2027 sea creíble en la demo

Propuesta a otras áreas, en orden de prioridad. Ninguna se aplicó. Cada una es independiente y se puede mostrar en la demo.

1. **Bloqueo y eliminación del certificado de antecedentes en la subida.** Filtro local por contenido antes de guardar y antes del modelo; rechazo, cuarentena y eliminación; quitar el tipo del formulario. Archivos: `agente/resguardo.ts`, `agente/lecturas.ts`, `lib/reglas/texto.ts`, `lib/documentos.ts`, `app/contratista/cargar` (EST5).
2. **Dejar de pedir lo que no se usa.** Quitar banco, tipo y número de cuenta; conservar solo el anverso de la cédula y eliminar la imagen al decidir el contratista; filtrar en `lib/permisos` la cédula, las filas de otras obras y el comentario libre. Archivos: `prisma/schema.prisma` (`DatosContratacion`), `app/trabajador/contratacion/page.tsx`, `lib/permisos/index.ts` (EST1).
3. **Bitácora de solo agregar y encadenada.** Sin actualizar ni borrar, con hash del registro anterior; reemplazar el `upsert` de `avisarAlEmpleador`. Archivos: `prisma/schema.prisma` (`Bitacora`), `app/agente/bitacora/route.ts`, `app/trabajador/acciones.ts` (EST8).
4. **Revisión humana demostrable.** Veredicto tras abrir documento y cita, motivo obligatorio al discrepar, panel de aprobación sin cambios y tiempo hasta aprobar. Archivos: `lib/correcciones/index.ts`, `prisma/schema.prisma` (`Correccion`), la pantalla de bandeja del administrativo (ubicación por confirmar con el área de producto) (EST4).
5. **"Mis días" y "Mis datos" como canal de derechos.** Folio, acuse, plazo y responsable por cada "no calza"; pantalla de acceso a los propios datos y pedidos de corrección, eliminación y revisión humana. Archivos: `app/trabajador/dias/page.tsx`, `app/trabajador/datos/page.tsx`, `app/trabajador/acciones.ts` (EST9).
6. **Aviso en dos capas, recortado a lo implementado.** Política pública versionada (art. 14 ter), aviso corto, dos tarjetas separadas, casillas sin premarcar, registro de versión, mención del proveedor del modelo y del registro de IP. Archivos: `app/trabajador/bienvenida/page.tsx`, `contenido/legal/textos-app/bienvenida-trabajador.md`, `prisma/schema.prisma` (`Consentimiento`) (EST2 y EST3).
7. **Conservación y supresión programadas.** Fecha de eliminación al cerrar una carpeta, trabajo mensual que propone y una persona que autoriza, con constancia sin contenido. Archivos: `agente/instrucciones/10-cierre.md`, `prisma/schema.prisma` (EST7).
8. **Documentos de respaldo, sin código.** Borrador de contrato de encargo con cadena de subencargo y cláusulas de transferencia, y evaluación de impacto base para clientes. Archivos nuevos del área legal en `contenido/legal/` (EST6 y EST10).

# Lo que no se pudo verificar

- Arts. 2 (g, n, w, x), 13, 14 d, 16 bis y 16 ter del texto nuevo y arts. 2, 10 y 21 del texto antiguo: se citan como los leyeron DAT y HAB4; no se releyeron hoy.
- Arts. 8 (oposición), de portabilidad, 14 bis, 14 septies, 26, 28 y 41 del texto nuevo: no leídos.
- Qué otros reglamentos existen (solo se conoce el Decreto 662 por título) y si la Agencia publicó listas o instrucciones.
- Si los dictámenes de la DT (628/2017, 541/24, 2927/58, 614/2026) fueron reconsiderados.
- Plazo de revisión del SII, plazo de prescripción de la responsabilidad del mandante (art. 183-B y siguientes) y otras guardas mínimas de documentos laborales.
- Si existe hoy una norma sobre decisiones automatizadas laborales, deber de reportar brechas (Ley 21.663 u otras) o evaluación de impacto, distinta de lo leído.
- Condiciones del proveedor del modelo (retención, entrenamiento, país de procesamiento) y contenido de la resolución exenta 202503748.
- Si una aceptación en pantalla cumple "por escrito" (art. 4 antiguo): depende de la ficha de firma electrónica.
- Estado del código: solo se usó lo que dicen DAT, HAB4 y la auditoría; no se releyó el repositorio. Ubicación exacta de la pantalla de bandeja del administrativo.
- Si el Consejo Directivo de la Agencia está constituido (solo prensa, no fuente).

# Cambios propuestos a otras áreas

Ninguno se aplicó. Los que ya figuran en `07-datos-personales.md` (tabla de diez cambios) siguen vigentes. Se agregan:

| # | Archivo | Texto actual | Texto propuesto |
|---|---|---|---|
| 1 | `CLAUDE.md` (donde diga "el agente propone, una persona decide") y `agente/instrucciones/00-rol-y-limites.md` | "El agente propone, una persona decide" | "El agente propone; la decisión de ingreso la toma una persona y la plataforma registra que la revisó" (EST4) |
| 2 | `contenido/legal/textos-app/bienvenida-trabajador.md` | "no le pedimos certificado", "ya lo retiramos", "recibe solo lo que necesita", "una persona revisará cualquier propuesta" | Quitar cada frase hasta que la función exista; agregar proveedor del modelo, país y registro de IP (EST3) |
| 3 | `agente/instrucciones/10-cierre.md` | "No borra nada de una carpeta cerrada" | "No borra el contenido mientras corra el plazo de conservación; cumplido, una persona autoriza la eliminación" (EST7) |
| 4 | `contenido/legal/cambios-propuestos.md` | (sin entrada) | Pasar las ocho prioridades de la lista anterior |

## Relacionado

- [[07-datos-personales]]
- [[05-habilitacion-extranjeros-menores-altura-antecedentes]]
- [[08-contrato-marco-y-alcance-de-la-plataforma]]
- `contenido/legal/auditorias/2026-12-19-auditoria-de-fichas.md`
- `contenido/legal/metodo/plantilla-ficha.md`
- `contenido/legal/metodo/criterios-por-especialidad.md`
