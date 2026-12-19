---
tags: [legal, propuesta, subcontratacion, datos-personales, minimizacion]
updated: 2026-12-19
---

# Comparativa: lo que la ley necesita para información y retención, frente a lo que la plataforma pide, guarda y muestra

**Estado:** PROPUESTA. Nada de este archivo está confirmado. Todo `[POR CONFIRMAR CON EL ABOGADO]`.
**Fecha:** 19 de diciembre de 2026.
**Pedido:** saber qué necesita estrictamente la constructora (mandante) para ejercer y poder probar su derecho de información y su derecho de retención (Código del Trabajo arts. 183-C y 183-D; Decreto 319 de 2006, arts. 10, 22 y 23; DS 76 si corresponde), y contrastarlo con lo que hoy pide, guarda y muestra la plataforma. Criterio rector: minimización, sobre todo de datos personales, porque hay decisiones asistidas por el agente.
**Criterios aplicados** (de `metodo/criterios-por-especialidad.md`): laboral (responsabilidad en la cadena: información y retención), civil (el día del conflicto: qué tendría que probar la constructora, ante quién, con qué documento), datos personales (minimización por etapa, quién ve qué, decisiones automatizadas) y auditoría adversarial.

## Cómo se verificó

- **LeyChile, 19 de diciembre de 2026: 13 consultas de 15.** Código del Trabajo (idNorma 207436): arts. 183-C, 183-D, 10 y 54. Decreto 319 de 2006 (idNorma 257655): arts. 1, 4, 7, 8, 10, 22 y 23. Decreto 76 de 2007 (idNorma 257601): art. 9 (más una búsqueda para ubicarlo). Texto vigente en todos; ninguna de esas normas está derogada. Lo que se cita como "literal" salió de esa lectura.
- **Lo que no se releyó hoy** se toma de las fichas y de la auditoría, y se rotula "según SUB2", "según DAT4", etc. Manda la auditoría de 2026-12-19 ([[2026-12-19-auditoria-de-fichas]]) donde corrige a una ficha.
- **Régimen de datos personales:** hoy rige la Ley 19.628 en su texto anterior. La Ley 21.719 rige desde el **15 de octubre de 2027** (Ley 21.855, DO 23 de noviembre de 2026). Los artículos de la ley nueva que se nombran aquí (3 c, 8 bis, 14 quáter, 34 ter) son estándar de diseño, no exigencia vigente, y se toman de EST1 y EST4 sin releerlos. Lo exigible hoy: art. 4 antiguo (autorización o ley que lo autorice) y art. 9 antiguo (usar los datos solo para los fines de la recolección), según DAT2 y EST1.
- **Código y pantallas:** solo lectura de `lib/permisos/`, `lib/carpeta/`, `lib/mes/`, `lib/tipos/documento.ts`, `agente/resguardo.ts`, `prisma/schema.prisma`, `app/contratista/cargar/`, `app/trabajador/` y las instrucciones del agente. No se auditó cada pantalla.

## 0. Respuesta corta

1. **La ley no obliga al mandante a tener ni a ver documentos de los trabajadores.** El art. 183-C da un derecho: ser informado "cuando así lo solicite" del "monto y estado de cumplimiento", acreditado por certificado de la Inspección del Trabajo "o bien por medios idóneos". Retener es otro derecho, con requisitos y un destino obligado (pagar al acreedor). Lo que la ley premia (responsabilidad subsidiaria en vez de solidaria, art. 183-D) es **haber ejercido** información y retención. Por eso lo que la constructora debe poder probar es **su propia conducta** (qué pidió, qué recibió, qué hizo), no el contenido de los papeles de cada persona.
2. **El mínimo estricto es corto:** la solicitud de información, el certificado recibido, la fecha y el período de servicio de cada trabajador en la obra (la responsabilidad se limita a ese tiempo), y, si hay retención, el título, el monto con su documento, la decisión humana y el pago al acreedor o la subrogación.
3. **Hoy la plataforma pide, guarda y muestra bastante más.** Al mandante le entrega documentos completos: el contrato de trabajo (que por el art. 10 n.º 2 del Código lleva nacionalidad, domicilio, correo y fecha de nacimiento), la planilla de cotizaciones y la planilla de pago de toda la empresa del contratista, el libro de asistencia con horas y el comentario libre del trabajador. Al trabajador le pide banco, tipo y número de cuenta, AFP y salud, que ningún cruce usa.
4. **Las tres recomendaciones que más reducen datos:** (a) dejar de pedir cuenta bancaria, AFP y salud (y no pedir la cédula); (b) que el mandante vea el **resultado** ("cotizado en el mes: sí o no", "contrato escrito y firmado: sí") y no el documento, con acceso excepcional registrado; (c) ocultar al mandante las planillas completas, las horas de entrada y salida y el comentario libre del trabajador.

## 1. Mínimo estricto que exige la ley

**Cómo se rotula cada fila:** **[LEY]** texto leído hoy en LeyChile. **[REGLAMENTO]** Decreto 319 o DS 76, leído hoy. **[DT]** criterio de la Dirección del Trabajo tomado de las fichas, no releído hoy y no es ley. **[PRÁCTICA]** lo prudente, que la ley no exige.

### 1.1 Derecho de información (art. 183-C incs. 1 y 2; Decreto 319 arts. 1, 4, 7, 8 y 10)

| Punto | Contenido |
|---|---|
| Qué debe poder acreditar | Que **solicitó** la información ("cuando así lo solicite") y que recibió el "monto y estado de cumplimiento de las obligaciones laborales y previsionales" del contratista y de sus subcontratistas. [LEY 183-C inc. 1] |
| Con qué documento o medio idóneo | "Certificados emitidos por la respectiva Inspección del Trabajo, o bien por medios idóneos que garanticen la veracidad". [LEY 183-C inc. 2; REGLAMENTO art. 1] El certificado de la Inspección revisa pago de remuneraciones, cotizaciones e indemnizaciones legales no controvertidas, sobre la base de comprobantes de remuneraciones, libro auxiliar, planillas de cotizaciones y avisos de término o finiquitos (esa documentación la presenta el contratista a la Inspección; no se le exige al mandante). [REGLAMENTO art. 8] Si el contratista opta por medios idóneos, "sólo se tendrán por debidamente certificadas" las obligaciones que consten en los certificados de la entidad verificadora. [REGLAMENTO art. 22] Que el certificado sea el formulario "F30-1": el nombre no figura en LeyChile (sin verificar, ver sección 6). |
| En qué plazo | La ley no fija plazo al contratista para informar: lo fija el contrato marco ("oportunamente" queda sin definir). La Inspección emite el certificado en **ocho días hábiles** (cinco si el contratista tiene 25 trabajadores o menos), con suspensión mientras el solicitante completa la documentación (hasta 5 días hábiles). [REGLAMENTO art. 10] Que el certificado no pueda ser del mes en curso viene de la Circular 51 de 2014 (según SUB3; vigencia actual sin verificar) [DT]. |
| Qué conserva como prueba | La solicitud (fecha, hora, medio, destinatario, texto, documentos pedidos y plazo dado), el certificado recibido con su período y su obra, y la fecha de recepción. [PRÁCTICA, derivada de que la subsidiariedad exige "hacer efectivo" el derecho: 183-D] |
| Qué EXIGE la ley | Nada al mandante como deber: es un "derecho". Lo único que sí le exige el reglamento es "elaborar y mantener a disposición de los servicios fiscalizadores la nómina actualizada de las empresas contratistas y subcontratistas" (art. 4): es una nómina de **empresas**, no de personas. |
| Práctica prudente (no es ley) | Contratos y liquidaciones: la DT dijo que el mandante puede requerirlos (Ord. 5554/2018) y acceder a "toda aquella información o documentación que resulte necesaria", incluido el registro de asistencia (Ord. 825/2021), con límites de finalidad y privacidad (Ord. 2864/2016) [DT, según SUB2]. Es una **facultad**, no una obligación, y no es ley. |

### 1.2 Derecho de retención (art. 183-C inc. 3 y 5; art. 183-D; Decreto 319 art. 23)

| Punto | Contenido |
|---|---|
| Qué debe poder acreditar | (1) Que el contratista "no acredit[ó] oportunamente el cumplimiento íntegro" en la forma señalada, **o** que la Dirección del Trabajo le notificó infracciones constatadas en fiscalizaciones al contratista. [LEY 183-C incs. 3 y 5; 183-D inc. 2] (2) Que el título es uno solo: "pago de remuneraciones y asignaciones en dinero, de las cotizaciones previsionales y de las indemnizaciones legales"; "esta retención no podrá tener un fundamento o título distinto". [REGLAMENTO art. 23] (3) Que retuvo "el monto de que es responsable" y no más (límite temporal: el período en que trabajaron para la obra, 183-B y 183-D). (4) Que con lo retenido **pagó** "al trabajador o institución previsional acreedora". [LEY 183-C inc. 3] |
| Con qué documento | Para la falta de acreditación: la solicitud con su plazo y la constancia de que el certificado no llegó, llegó incompleto o declara deuda. Para la notificación de la DT: el aviso de la DT. Para el monto: un documento que lo consigne (el certificado si declara la deuda, una planilla, una liquidación o un finiquito); el agente no calcula sueldos (instrucción 08). Para el pago: comprobante del pago al acreedor. |
| En qué plazo | La ley no fija plazo de retención ni de devolución. El "oportunamente" lo fija el contrato (cláusula quinta n.º 2: día 10 del mes siguiente). La ley no regula qué pasa si el contratista acredita después de retenido (zona gris: SUB2). |
| Qué conserva como prueba | Aviso previo y su medio, documento fuente y cálculo del monto, título invocado, quién decidió y cuándo (persona, no el agente), estado de pago retenido, comprobante de pago al acreedor y, si el contratista acredita después, la liberación. [PRÁCTICA, necesaria para 183-D] |
| Qué EXIGE la ley | El título limitado del art. 23, el tope del monto adeudado y el **destino**: pagar con lo retenido. Retener y no pagar incumple el inc. 3 (según PLA1 la jurisprudencia lo vuelve a hacer solidario; roles no leídos). |
| Práctica prudente (no es ley) | Separar en bolsas distintas la retención legal y la garantía contractual (cláusulas quinta n.º 5, novena n.º 4 y undécima: ver PLA2 y auditoría). El contrato marco de ejemplo descuenta multas "de las retenciones" y eso consume lo que el art. 183-C manda pagar al trabajador. |

### 1.3 Pago por subrogación (art. 183-C inc. 4)

| Punto | Contenido |
|---|---|
| Qué debe poder acreditar | Que "pag[ó] por subrogación al trabajador o institución previsional acreedora": a quién, cuánto, por qué obligación (remuneración, cotización, indemnización), de qué período en la obra y cuándo. [LEY 183-C inc. 4: "podrá pagar por subrogación"] Para repetir contra el contratista, la auditoría cita CC 1522 y 1610 n.º 3 (no releídos hoy). |
| Con qué documento | Comprobante del pago (transferencia, vale vista, depósito o pago a la institución), recibo o liquidación del acreedor, y el documento que consigna la deuda. |
| En qué plazo | La ley no fija plazo ni forma. |
| Qué conserva como prueba | Nombre y RUT del acreedor (o de la institución), monto, fecha, obligación y comprobante. [PRÁCTICA] |
| Qué EXIGE la ley | Nada más que pagar al acreedor correcto. No exige guardar datos bancarios del trabajador: el art. 54 del Código dice que el pago por transferencia es "a solicitud del trabajador" y se puede pagar con cheque o vale vista. |
| Práctica prudente (no es ley) | Si se paga por transferencia, pedir la cuenta en ese momento, para ese pago, y no guardarla después (zona gris: ver sección 3.4). |

### 1.4 Lo que no es información ni retención: seguridad e ingreso

El **DS 76, art. 9 n.º 3** (leído hoy) dice que la empresa principal "deberá vigilar el cumplimiento por parte de las empresas contratistas y subcontratistas de la obligación de informar a sus trabajadores de los riesgos", y de "la entrega y uso correcto de los elementos y equipos de protección". Es un deber de **vigilar**, propio de la constructora y distinto de los derechos de los arts. 183-C y 183-D. No dice qué papel debe recibir ni exige la hoja firmada por el trabajador (la auditoría confirma que la ley exige la conducta del empleador, no la hoja). Lo mismo vale para el permiso de trabajo (Ley 21.325, según legajo L6, no releída) y el examen de altura (base no verificada). Estos papeles sirven al **control de ingreso** de la obra, que es una regla del contrato marco (cláusula sexta) y no un requisito de información o retención. Se incluyen en la tabla de la sección 2 solo para decidir qué ve el mandante.

## 2. Comparativa por dato o documento

**Recomendaciones:** CONSERVAR, DEJAR DE PEDIR, OCULTAR AL MANDANTE, MOSTRAR SOLO EL RESULTADO. "Hoy" es lo que dice el código leído, no lo que dicen los textos de pantalla. El filtro `lib/permisos` limita **filas** (qué documentos, trabajadores y registros entran al alcance del mandante), no **columnas**: una fila dentro del alcance puede traer todos sus campos, y cada pantalla decide cuáles muestra (no auditadas una por una).

| Dato o documento | ¿Lo exige la ley para información o retención? | ¿Lo pide hoy la plataforma? | ¿Lo ve hoy el mandante? | Recomendación |
|---|---|---|---|---|
| **Contrato de trabajo y anexos** | No. Ni el art. 183-C ni el art. 8 del Decreto 319 lo nombran. La DT admite que el mandante lo requiera (Ord. 5554/2018) [DT]. Para el período en la obra bastan las fechas de inicio y término | Sí, es obligatorio para cargar un trabajador (`app/contratista/cargar`: sin contrato se rechaza) | **Sí, el documento completo** (`contrato_trabajo` y `anexo` están en `DOCUMENTOS_DEL_MANDANTE`). Por el art. 10 n.º 2 del Código (leído hoy) trae nacionalidad, domicilio, correo, fecha de nacimiento y remuneración | **CONSERVAR** (lo revisa el agente para el ingreso). **MOSTRAR SOLO EL RESULTADO** al mandante: "contrato escrito y firmado: sí", fecha de inicio, fecha de término, función. **OCULTAR** el documento completo, con acceso excepcional registrado. Discrepa de la matriz de DAT4, que lo deja visible: ver 3.5 |
| **F30-1** (certificado de cumplimiento) | **Sí**, es el medio principal de acreditación (183-C inc. 2; Decreto 319 arts. 1 y 8). El nombre "F30-1" no figura en LeyChile | Sí, obligatorio cada mes (`lib/mes`: "Certificado F30-1", guardado como `otro` ligado al contrato marco) | Sí, por regla expresa de `lib/permisos` | **CONSERVAR.** Es dato de la empresa y de la obra. Revisar si el certificado trae nombres y RUT de personas (no verificado) |
| **F30** (certificado de antecedentes laborales y previsionales) | No: no acredita cumplimiento de un período ni de una obra (SUB2). Es antecedente de la empresa | El código no tiene casilla; el contrato marco (cláusula quinta n.º 3 y n.º 8) lo pide | No hay archivo en el código | **DEJAR DE PEDIR como respaldo de cumplimiento.** Si se quiere como antecedente de la empresa (multas, deuda histórica) no hay problema de datos de personas |
| **Planilla de cotizaciones** | No figura entre lo que el mandante deba recibir. El art. 8 del Decreto 319 la cuenta entre lo que revisa la **Inspección**. Por sí sola no es "medio idóneo" (eso es el certificado de una entidad verificadora, arts. 15 a 22, según PLA1). Sirve para fijar el **monto** si hay que retener | Sí, obligatoria cada mes (`lib/mes`) | **Sí, el documento completo** (`planilla_cotizaciones`). Es de toda la empresa: incluye a personas de otras obras y de otros mandantes (DAT4) | **MOSTRAR SOLO EL RESULTADO** por trabajador de la obra ("cotizado en el mes: sí, no o explicado"). **OCULTAR** la planilla completa. Pedirla en dos pasos (ver 3.3) |
| **Planilla de pago y liquidaciones** | No para el mandante. El art. 54 del Código obliga al empleador a entregar el comprobante **al trabajador**. El art. 8 del Decreto 319 los cuenta entre lo que revisa la Inspección. La DT admite que el mandante los requiera (Ord. 5554/2018) [DT] | Opcional (`planilla_pago`, `obligatorio: false`) | **Sí, el documento completo.** Puede traer cuotas sindicales, pensión alimenticia, préstamos y personas ajenas a la obra (DAT4) | **DEJAR DE PEDIR como regla mensual.** Pedirla solo ante una diferencia o si falta el F30-1, y solo las filas de las personas afectadas. **OCULTAR** al mandante: mostrar "remuneración pagada: sí o no" y el monto adeudado cuando haya retención |
| **Monto del sueldo y jornada** | No | Se leen del contrato y se guardan en `Asignacion.sueldo` y `jornada` | El filtro de asignaciones entrega la fila completa; no se verificó qué pantalla lo muestra | **OCULTAR** el monto al mandante. El agente compara con el mínimo y el mandante ve el resultado. "No apto por sueldo bajo" es política de la plataforma, no ley (auditoría) |
| **Finiquito** | Parcialmente: el art. 8 del Decreto 319 lo nombra como documentación de la Inspección; las indemnizaciones legales por término integran lo que responde el mandante (183-B, 183-D). El finiquito es obligación del empleador (art. 177) | **No hay tipo de documento ni campo** en el código; la cláusula novena n.º 3 y la instrucción 09 lo piden por mensaje | No aplica | **CONSERVAR solo el resultado:** fecha, "ratificado: sí o no", "pagado o a disposición: sí o no" y monto de indemnización si lo hay (define qué se retiene). No guardar el documento en el mandante |
| **Comprobante de la carta de término** (con copia a la DT) | No para información o retención. Es deber del empleador (art. 162). Importa al mandante porque sin cotizaciones íntegras el despido no pone término al contrato (art. 162, según SUB1) y la nulidad podría alcanzarlo (jurisprudencia solo por prensa) | No hay campo; la instrucción 09 pide "carta con copia a la DT, cotizaciones al día y finiquito" | No aplica | **CONSERVAR solo el resultado:** "carta enviada con copia a la DT: sí, [fecha]" y "cotizaciones al día al término: sí o no". No el documento |
| **Foto de la cédula** | No | La instrucción 03 pide "foto de su cédula por los dos lados". **El código no la recoge:** la solicitud solo pide RUT, teléfono y correo (`app/trabajador/datos`), y no hay campo de carga de cédula | No | **DEJAR DE PEDIR** y corregir la instrucción 03. Validar el RUT por dígito verificador. Si más adelante hace falta verificar identidad, que sea sin conservar la imagen (EST1) |
| **Fecha de nacimiento** | No. El contrato la lleva (art. 10 n.º 2), pero eso es del empleador | El lector la lee y solo conserva "cumple la edad mínima" (`agente/resguardo.ts`). Pero el contrato completo, que sí se guarda, la trae | Dentro del contrato completo | **DEJAR DE GUARDAR** como dato propio (ya es así). **OCULTAR** al mandante: no mostrar el contrato completo |
| **Nacionalidad o tipo de identificación** | No | El lector la lee y solo conserva "exige permiso: sí" (`resguardo.ts`). El contrato completo la trae | Dentro del contrato completo | Igual que la fecha de nacimiento |
| **Número de cuenta bancaria** (banco, tipo y número) | No. El pago es del empleador, fuera de la plataforma (art. 54) | **Sí**, al contratar (`DatosContratacion`, `app/trabajador/contratacion`). Ningún cruce lo usa (EST1, auditoría) | No (filtro `datosContratacion: NADA`). Lo ve el contratista | **DEJAR DE PEDIR.** Única excepción propuesta: pago por subrogación, pedido en ese momento y no guardado (ver 3.4) |
| **Previsión (AFP) y salud (Fonasa o isapre)** | No. Las cotizaciones se acreditan por el certificado de la empresa, no por la afiliación de cada persona. El nombre de la institución para una subrogación sale de la planilla | **Sí**, obligatorias al contratar (`guardarContratacion`: sin AFP y salud rechaza con "falta_prevision"). Hoy ningún cruce las usa (DAT2) | No (`NADA`). Lo ve el contratista | **DEJAR DE PEDIR** en la plataforma: las usa el contrato de trabajo que redacta el contratista fuera de ella. Zona gris: "isapre" puede inferir situación socioeconómica (art. 2 g nuevo) |
| **Teléfono y correo del trabajador** | No | Sí, al menos uno (sirve para el enlace y la copia de la firma) | El filtro de trabajadores entrega la fila completa (incluye teléfono, correo y código del enlace personal); no se verificó qué pantalla lo muestra | **CONSERVAR** para contratista y trabajador. **OCULTAR** al mandante, incluido el código del enlace (acceso a la carpeta del trabajador) |
| **Licencia médica: folio y fechas** | No. Solo sirve para explicar una diferencia entre días trabajados y cotizados (SUB3; DFL 44 art. 22, no releído) | La instrucción 09 pide folio y fechas por mensaje; no hay campo en `prisma/schema.prisma` | Pregunta abierta de la instrucción 09: si el mandante ve el folio | **CONSERVAR** las fechas. **MOSTRAR SOLO EL RESULTADO** al mandante: "ausencia explicada por licencia hasta [fecha]". El folio queda en el contratista (coincide con DAT4) |
| **Licencia médica: diagnóstico** | No | No se pide ni se guarda, pero la foto de una licencia puede traerlo y el archivo queda en el almacén (DAT4, auditoría) | Depende de dónde se suba: lo que cae en uno de los tres espacios de `papel_legajo` es visible | **DEJAR DE PEDIR la imagen:** que el contratista escriba folio y fechas. Bloquear y eliminar al subir |
| **Certificado de antecedentes** | No (CT art. 2; Ord. 628/2017 y 541/24, según legajo L8, no releídos) | No se ofrece. Si llega, `contieneFrase` lo detecta solo con palabras completas: "CertificadoAntecedentes" o "IMG_001.jpg" pasan, el archivo queda guardado y el modelo ya lo recibió (auditoría; AG-A1) | Si llega por un espacio de `papel_legajo`, queda visible para el mandante | **DEJAR DE PEDIR.** Bloquear y eliminar al subir (AG-A1 y AG-B8 de `cambios-propuestos.md`) |
| **Permiso de trabajo** | No para 183-C o 183-D. Base: Ley 21.325 (según legajo L6, no releída) | Llega como `otro` ligado al trabajador. El lector conserva "autorizado hasta" (`resguardo.ts`) | El archivo no (`otro` con asignación está fuera del filtro). Sí ve el veredicto y su cita | **MOSTRAR SOLO EL RESULTADO:** "autorizado para trabajar hasta [fecha]". El archivo queda con el contratista |
| **Examen de altura** | No para 183-C o 183-D. Base legal del examen: no verificada (HAB3 derribada por la auditoría) | Igual que el permiso. Se conserva "apto" y vigencia | Igual que el permiso | **MOSTRAR SOLO EL RESULTADO:** "apto hasta [fecha]" |
| **Derecho a saber, EPP y reglamento interno** (hoja firmada) | No para 183-C o 183-D. El DS 76 art. 9 n.º 3 manda **vigilar** que se informe y se entreguen EPP; no manda recibir el papel | Sí, tres espacios obligatorios (`PAPELES_EXIGIDOS`; se guardan como `papel_legajo`) | Sí, el documento completo | **MOSTRAR SOLO EL RESULTADO** ("informado el [fecha]", "EPP entregado", "reglamento entregado") con acceso excepcional. Zona gris: la responsabilidad del art. 183-E es propia de la constructora, y ahí puede convenirle guardar la hoja (ver 3.5) |
| **Firma electrónica: huella, IP y navegador, correo de copia** | No | Sí, por cada firma (`FirmaElectronica`: `huella`, `evidencia`, `copiaEnviadaA`; la firma de la demo es simulada) | El filtro de firmas entrega la fila completa. De lo leído, solo la pantalla del trabajador muestra `copiaEnviadaA` | **CONSERVAR** (prueba del empleador). **OCULTAR** al mandante `evidencia` y `copiaEnviadaA`; mostrar "firmado por ambas partes: sí, [fecha]" |
| **Asistencia diaria: días de presencia** | No la exige para información o retención. Sí importa el **período** de servicio en la obra (183-B y 183-D: "tiempo o período"): primer y último día. La DT admite el acceso al registro (Ord. 825/2021) con límites (Ord. 2864/2016) [DT] | Sí: ficha diaria del contratista y control de asistencia de la obra | Sí, todos los días, con nombre y RUT | **CONSERVAR** los días de presencia por persona (es control de acceso de la obra, lícito: ficha 03). Es la base del cruce con cotizaciones |
| **Asistencia: horas de entrada y salida** | No | Sí (`RegistroDia.horaEntrada` y `horaSalida`) | Sí | **OCULTAR** al mandante; el contratista y el trabajador sí las ven. El mandante necesita el día, no la hora. Evita que el control de acceso pase a ser registro legal de asistencia (ficha 03) |
| **Comentario libre del trabajador** ("no calza") | No | Sí, de 5 a 500 caracteres (`RegistroDia.comentarioTrabajador`) | Sí: la pantalla de asistencia lo muestra (`app/asistencia/Personas.tsx`) | **OCULTAR** el texto libre al mandante. Mostrar "reclamado" y un motivo estructurado (DAT4) |

## 3. Mínimo viable

### 3.1 Lo que debe quedar en la plataforma

| N.º | Qué | Para qué derecho |
|---|---|---|
| M1 | **Solicitud de información:** fecha, hora, medio, destinatario, texto, documentos pedidos y plazo dado; recordatorios | Información (prueba de haber "solicitado") |
| M2 | **Certificado de la Inspección** (o de entidad verificadora) por obra y mes: copia, fecha de emisión, período, resultado ("sin deuda" o "con deuda $X") | Información y retención |
| M3 | **Nómina de contratistas y subcontratistas** de cada obra | Obligación del art. 4 del Decreto 319 |
| M4 | **Por trabajador, lo mínimo para identificarlo y fijar el período:** nombre, RUT, contratista, fecha de inicio y fecha de término en la obra | Límite temporal de la responsabilidad (183-B y 183-D) |
| M5 | **Resultado mensual por trabajador:** "cotizado en el mes: sí, no o explicado" y días de presencia (no las horas), derivado de documentos que el contratista conserva | Detectar la falta de acreditación |
| M6 | **Término de contrato, solo el resultado:** fecha, "carta con copia a la DT: sí", "cotizaciones al día al término: sí o no", "finiquito ratificado: sí o no", "indemnización pagada: sí o no" y monto | Retención (indemnizaciones) y riesgo del art. 162 |
| M7 | **Aviso de la DT** sobre infracciones constatadas al contratista, con su fecha | Retención por la vía del 183-C inc. 5 y 183-D inc. 2 |
| M8 | **Retención:** propuesta del agente, **decisión de una persona** (quién y cuándo), título, monto, documento que lo respalda, cálculo, destino y **comprobante de pago al acreedor**; liberación si el contratista acredita | Retención y art. 23 |
| M9 | **Subrogación:** acreedor (nombre y RUT o institución), monto, fecha, obligación y comprobante | Pago por subrogación |
| M10 | **Bitácora de accesos:** quién abrió qué documento y cuándo, y qué vio la persona antes de decidir (EST4) | Decisiones asistidas; acceso excepcional |

### 3.2 Lo que sobra

Cédula (imagen o dato), fecha de nacimiento, nacionalidad y tipo de identificación (como dato propio), banco, tipo y número de cuenta, AFP y salud de cada persona, certificado de antecedentes, diagnóstico y folio de licencias en el mandante, F30 como prueba de cumplimiento, planilla de pago y liquidaciones como regla mensual, planilla de cotizaciones completa en la vista del mandante, monto de sueldo y jornada en la vista del mandante, horas de entrada y salida y comentario libre en la vista del mandante, y `evidencia`, `copiaEnviadaA` y código del enlace en la vista del mandante.

### 3.3 Pedir los documentos en dos pasos

La ley acredita con el certificado, no con las planillas. Propuesta, que aplica el principio de minimización por etapa:

- **Paso 1 (cada mes):** F30-1 de la obra y el mes. Si "sin deuda" y el período calza, el mes se cierra con M2, M4 y M5.
- **Paso 2 (solo con diferencia):** si el F30-1 no llega, llega con deuda, o el cruce de días muestra una diferencia sin explicar, se piden la planilla de cotizaciones y, si hace falta, las liquidaciones **de las personas afectadas**, para fijar el monto (art. 183-C inc. 3: "el monto de que es responsable").

Hoy la plataforma pide siempre la planilla de cotizaciones y opcionalmente la de pago (`lib/mes`). Contra esta propuesta pesa que el cruce mensual "día trabajado contra día cotizado" es el valor agregado de la plataforma y exige la planilla cada mes: es una **decisión de producto**, no un requisito legal. Si se mantiene la planilla mensual, que sea con las filas de la obra (idealmente filtrada por el contratista antes de subirla: factibilidad por confirmar) y que el mandante vea solo el resultado.

### 3.4 Conservación y casos de borde

- **Plazos de exposición:** la acción del trabajador prescribe en 6 meses desde el término de los servicios, hasta un año con reclamo administrativo (CT art. 510, según SUB1), y el cobro de cotizaciones en 5 años desde el término de los servicios (DL 3.500 art. 19, según SUB1). SUB1 propone no borrar la carpeta antes de 5 años; el legajo (nota 5) lo repite como plazo **recomendado**, no verificado como obligación para el mandante.
- **Lectura A (minimización):** el mandante guarda 5 años solo M1 a M10 (prueba de su conducta y resultados) y borra los documentos con datos personales una vez cerrado el mes, salvo retención o reclamo abierto. Riesgo: si el contratista desaparece o quiebra, el mandante no tiene el papel para defenderse.
- **Lectura B (prueba):** guarda los documentos 5 años. Riesgo: acumula datos que la ley no le exige y que, con la ley nueva (vigencia desde el 15 de octubre de 2027), serían tratamiento sin necesidad (art. 3 c y 34 ter c nuevos, según EST1).
- **Propuesta intermedia:** el mandante guarda M1 a M10 más el **certificado** (M2) por 5 años; los documentos con datos personales de las personas (contrato, planillas, liquidaciones) quedan en poder del contratista, que es el empleador y debe conservarlos, y el mandante se los exige cuando los necesite (derecho de información). Decide el abogado.
- **Cuenta bancaria en una subrogación:** si hay que pagar por transferencia, pedirla al trabajador o al contratista **en ese momento** y no guardarla; o pagar con vale vista o cheque a nombre del trabajador (art. 54, inc. 2, lo reconoce como medio de pago). Zona gris: si la subrogación a un trabajador exige su consentimiento.
- **Sin datos de terceros:** el agente no debe copiar a ningún campo lo que un documento traiga fuera de su finalidad (diagnóstico, sindicato) y debe avisar al contratista que suba el correcto (DAT4).

### 3.5 Decisiones asistidas y puntos donde esta propuesta discrepa de las fichas

- **Mostrar un resultado ("cotizado: no") sobre una persona con nombre es una decisión basada en un tratamiento automatizado** (art. 8 bis nuevo, vigencia desde el 15 de octubre de 2027; hoy es estándar de diseño). Para sostener "una persona decide": que el resultado muestre la cita del documento y no solo el veredicto, que la persona del mandante registre qué abrió antes de decidir una retención, y que exista la ruta "pedir revisión de una persona" (EST4). La retención solo la decide el administrador de obra (`decidir_sancion` en `lib/permisos`).
- **Resultado por contratista, no por persona, como primera vista.** Para el mandante basta "contratista al día en [mes]" o "con diferencias en N personas"; el detalle por persona se despliega solo ante diferencia. Reduce cuántas personas con nombre aparecen en la pantalla del mandante.
- **Discrepa de la matriz de DAT4** en el contrato de trabajo (DAT4 y legajo L1 lo dejan visible para el mandante): aquí se propone mostrar el resultado, porque el art. 10 n.º 2 del Código obliga a que el contrato lleve justo los datos que la plataforma descarta al leer (nacimiento, nacionalidad). **Lectura A:** el mandante ve el contrato completo, apoyado en el Ord. 5554/2018 [DT]; es lícito pero amplio. **Lectura B (la de esta propuesta):** ve el resultado y pide el documento por acceso excepcional registrado.
- **Discrepa de la planilla de cotizaciones de DAT4 y legajo L10** (visible para el mandante): se propone resultado, por contener personas ajenas a la obra.
- **Papeles de seguridad:** el art. 183-E hace a la constructora responsable en forma propia de la protección de todos los que trabajan en su obra. Eso puede justificar que guarde la hoja firmada (su prueba de haber vigilado). Decisión del abogado, no de esta comparativa.

## 4. Qué debe ver cada rol (propuesta mínima)

Roles del código (`prisma/schema.prisma`, enum `Rol`): administrador de obra, administrativo de obra y contratista; el trabajador entra por su enlace. Acciones en `lib/permisos`: el administrador decide sanciones y retenciones; el administrativo aprueba ingresos y carga la asistencia.

| Dato o vista | Administrador de obra | Administrativo de obra | Contratista | Trabajador |
|---|---|---|---|---|
| Nombre, RUT, contratista, fecha de inicio y de término en la obra | Sí | Sí | Sí (los suyos) | Sí (los propios) |
| Contrato de trabajo y anexos | Resultado y fechas; documento solo por acceso excepcional registrado | Igual | Sí | Sí |
| F30-1 y certificado de entidad verificadora | Sí | Sí | Sí | No |
| Planilla de cotizaciones | Resultado por persona de la obra | Resultado por persona de la obra | Sí (la suya) | Sus propios días cotizados |
| Planilla de pago y liquidaciones | Resultado y monto adeudado si hay retención; filas de la obra solo por acceso excepcional | No | Sí (las suyas) | Las propias |
| Sueldo y jornada (monto) | Resultado de la comparación con el mínimo | Igual | Sí | Sí |
| Término de contrato (carta, cotizaciones al término, finiquito) | Resultado con fechas | Resultado con fechas | Sí | Sí |
| Retención y subrogación (M7 a M9) | Sí; decide | Solo estado | Sí (lo que le toca) | No |
| Datos de contratación (AFP, salud, banco) | No | No | Hoy sí; esta propuesta dice dejar de pedirlos | Hoy sí; ídem |
| Licencia médica | "Ausencia explicada hasta [fecha]" | Igual | Folio y fechas | Sí |
| Permiso de trabajo y examen de altura | "Autorizado o apto hasta [fecha]" | Igual | Estado | Sí |
| Papeles de seguridad (derecho a saber, EPP, reglamento) | Resultado con fecha; hoja por acceso excepcional | Igual | Sí | Sí |
| Firma: huella, IP y navegador, correo de copia | No; solo "firmado por ambas partes, [fecha]" | Igual | Sí | Su copia |
| Asistencia: días de presencia | Sí (de su obra) | Sí (de su obra) | Solo sus trabajadores | Solo sus días |
| Asistencia: horas de entrada y salida | No | Solo al cargar el archivo del día | Solo sus trabajadores | Solo sus días |
| Comentario libre del trabajador | No; "reclamado" y motivo estructurado | Igual | Sí | Sí |
| Teléfono, correo y código del enlace del trabajador | No | No | Sí | Sí (los propios) |
| Bitácora de accesos (M10) | Sí | No | No | No |

## 5. Cambios propuestos a otras áreas

Nada está aplicado. Los lleva al dueño de cada área quien coordine `contenido/legal/cambios-propuestos.md`. Prioridad: (A) cambia lo que se muestra o se pide hoy; (B) ajuste de texto o de instrucción; (C) hoja de ruta.

### Plataforma

1. **(A) `prisma/schema.prisma`, modelo `DatosContratacion` y `app/trabajador/contratacion/page.tsx`, `app/trabajador/acciones.ts` (`guardarContratacion`).**
   - **Texto actual:** el modelo guarda `afp`, `salud`, `banco`, `tipoCuenta`, `numeroCuenta`; `guardarContratacion` rechaza con "falta_prevision" si no hay AFP y salud.
   - **Propuesto:** eliminar `banco`, `tipoCuenta` y `numeroCuenta` del modelo y de la pantalla; hacer `afp` y `salud` opcionales o retirarlos; quitar el rechazo "falta_prevision". Comentario del modelo: "Lo que se pida aquí lo usa una función de la plataforma; si ninguna lo usa, no se pide."
2. **(A) `lib/permisos/index.ts`, constante `DOCUMENTOS_DEL_MANDANTE`.**
   - **Texto actual:** `["contrato_marco", "contrato_trabajo", "anexo", "papel_legajo", "asistencia", "planilla_pago", "planilla_cotizaciones"]`.
   - **Propuesto, paso 1 (inmediato):** `["contrato_marco"]`, más la excepción ya existente del F30-1 (`otro` ligado solo al contrato marco). Paso 2: el mandante ve contrato, papeles de seguridad, planillas y asistencia solo como **resultado** (vista derivada) y el documento completo por una ruta de acceso excepcional que escriba en la bitácora. Si el paso 1 rompe la pantalla del legajo del mandante (las citas de los hallazgos apuntan a documentos), la plataforma decide cuánto se puede hacer antes del corte.
   - **Comentario del README (sección "Pendiente de legal"):** reemplazar por "Provisorio: el mandante ve el resultado, no el documento. La lista la fija `contenido/legal/comparativa-informacion-retencion.md`, pendiente de confirmación."
3. **(A) `lib/permisos/index.ts`, filtro por columnas.**
   - **Texto actual:** el filtro limita filas (`trabajadores`, `firmas`, `asignaciones`, `registrosDia`) y no columnas.
   - **Propuesto:** en toda consulta del mandante, un `select` explícito que excluya `Trabajador.telefono`, `email` y `enlace`; `FirmaElectronica.evidencia` y `copiaEnviadaA`; `Asignacion.sueldo` y `jornada`; `RegistroDia.horaEntrada`, `horaSalida` y `comentarioTrabajador`. Agregar a `permisos.test.ts` una prueba por columna.
4. **(B) `app/asistencia/Personas.tsx`, línea 50.**
   - **Texto actual:** `const reclamo = persona.confirmacion === "no_calza" ? persona.comentarioDelTrabajador : null;` (se muestra el texto libre).
   - **Propuesto:** mostrar "Reclamado" y un motivo de una lista corta; el texto libre solo al contratista y al trabajador.
5. **(B) `lib/mes/index.ts`, `PAPELES_DEL_CIERRE`.**
   - **Texto actual:** `cotizaciones` obligatorio; `pagos` opcional.
   - **Propuesto:** F30-1 obligatorio; planilla de cotizaciones y de pago "a pedido ante diferencia" (3.3), o, si el equipo conserva el cruce mensual, planilla de cotizaciones con las filas de la obra y `pagos` solo a pedido.

### Agente

6. **(B) `agente/instrucciones/03-ingreso-trabajador-nuevo.md`, líneas 12 y 51.**
   - **Texto actual:** "nombre, RUT, foto de la cédula por los dos lados y la función a la que viene" y "necesito una foto de su cédula por los dos lados".
   - **Propuesto:** "nombre, RUT y la función a la que viene. El RUT se valida por su dígito verificador; no se pide la cédula." Borrar la frase del mensaje al trabajador.
7. **(B) `agente/instrucciones/08-control-mensual.md`.**
   - **Texto actual (sección "Qué hace si está todo bien"):** "Deja el mes cerrado y cuadrado en el expediente del mandante, con la lista de trabajadores y sus días."
   - **Propuesto:** "Deja el mes cerrado con el resultado por contratista y, solo ante diferencia, por persona de la obra. No le muestra al mandante documentos con datos de personas: le muestra el resultado y la cita."
   - **Texto actual (punto abierto 2):** "Si basta el F30-1 o se deben pedir además las planillas y las liquidaciones de sueldo."
   - **Propuesto:** "Propuesta: el F30-1 acredita el estado de la obra; la planilla de cotizaciones y, si hace falta, las liquidaciones de las personas afectadas se piden solo ante una diferencia (art. 8 del Decreto 319 las cuenta entre lo que revisa la Inspección). Confirma el abogado."
8. **(B) `agente/instrucciones/09-ausencias-y-termino.md`, última pregunta abierta (línea 148).**
   - **Texto actual:** "Si el mandante puede ver el folio y las fechas de una licencia médica, o solo que la…"
   - **Propuesto:** "El mandante ve solo 'ausencia explicada hasta [fecha]'. El folio queda en el contratista."
9. **(A) Detección de antecedentes y licencias.** Sin cambio nuevo: sigue AG-A1 y AG-B8 de `cambios-propuestos.md` (bloquear y eliminar al subir).

### Obra (contrato marco y legajo)

10. **(B) `contenido/obra/contrato-marco.md`, cláusula quinta n.º 3.**
    - **Texto actual:** "el certificado de antecedentes laborales y previsionales (F30) vigente; … las planillas de cotizaciones previsionales pagadas de todos los trabajadores que prestaron servicios en la Obra durante el mes".
    - **Propuesto:** quitar el F30 de la lista de respaldo de cumplimiento (o rotularlo "antecedente de la empresa, no acredita cumplimiento"); las planillas "a solicitud de la Constructora ante una diferencia o la falta del F30-1". Tarea ligada a SUB3 y a las correcciones de SUB5 (quinta n.º 6, novena n.º 4 y undécima).
11. **(B) `contenido/obra/contrato-marco.md`, cláusula duodécima.**
    - **Texto actual:** "El Contratista autoriza al Mandante a revisar los documentos laborales y previsionales de los trabajadores que prestan servicios en la Obra, solo para verificar el cumplimiento de este contrato."
    - **Propuesto:** "El Mandante accede al certificado F30-1 y al resultado de la revisión de cada mes. Accede a los documentos de una persona solo ante una diferencia que afecte el monto de que es responsable, queda registro del acceso, y no los usa para otro fin ni los comparte con terceros." (La autorización del contratista no puede ceder más datos de los que la ley permite: SUB2.)
12. **(B) `contenido/legal/legajo.md`, filas L1 y L10.**
    - **Texto actual:** L1 "Quién lo ve: M: sí"; L10 "M: estado, F30-1 y planilla de cotizaciones; de la planilla de pago y las liquidaciones, solo las filas de trabajadores de esta obra".
    - **Propuesto:** L1 "M: resultado y fechas; documento por acceso excepcional"; L10 "M: F30-1 y resultado por persona; planillas por acceso excepcional ante diferencia".

### Textos de pantalla

13. **(B) `contenido/legal/textos-app/bienvenida-trabajador.md`.** La frase "recibe solo lo que necesita" solo puede quedar cuando se aplique la recomendación 2 y la 3 de esta sección; mientras tanto no se afirma (hallazgo alto 2 de la ficha 07).

## 6. Lo que no se pudo verificar

- **Que el "F30-1" sea el certificado del art. 183-C inc. 2.** El nombre no figura en LeyChile. SUB2 y SUB3 lo tratan como tal (fuente: sitio de la DT); PLA1 lo marca "no verificado". Si el F30-1 en línea desglosa deuda por persona o monto, o lista nombres y RUT: sin verificar.
- **Quién carga con la prueba** de haber ejercido información y retención (PLA1: "no verificado") y el valor probatorio del registro de una plataforma privada.
- **Texto de los dictámenes** Ord. 5554/2018, 825/2021, 2864/2016, 800/2017 y 4958/2018 de la DT: tomados de SUB2, no releídos hoy. Tampoco si fueron reconsiderados.
- **Arts. 14 a 21 del Decreto 319** (entidades de verificación): solo se releyó el art. 22. Que una planilla de cotizaciones no sea "medio idóneo" sale de PLA1 y no de una relectura.
- **Jurisprudencia** sobre retención sin pago (roles 3.293-2022 y 16.703-2019, según PLA1) y sobre nulidad del despido y mandante (solo prensa).
- **CC 1522 y 1610 n.º 3** (subrogación y repetición), citados por la auditoría y no releídos.
- **Si la subrogación a un trabajador exige su consentimiento** o forma especial: sin verificar.
- **Plazo de conservación para el mandante:** ninguna norma leída lo fija. Ord. 834/2021 de la DT (para el empleador) y Ley 17.322 art. 31 bis, según legajo nota 5, no releídos. Código Tributario art. 17 (conservación de documentación contable) no aplica a estos papeles sin análisis.
- **Ley 21.325 y base del examen de altura** (DS 594, DS 44 y compendio de la SUSESO): no releídos; el examen sigue "no verificado".
- **DFL 44 art. 22** (días con subsidio y cotización) y la regla para AFP: no releídos.
- **Datos personales:** arts. 3 c, 8 bis, 14 quáter y 34 ter de la ley nueva y arts. 4 y 9 de la antigua se citan como los leyó EST1, EST4 y DAT2; no releídos hoy. Qué datos trae el reverso de la cédula: sin verificar (queda irrelevante si no se pide la cédula).
- **Pantallas:** no se revisó cada pantalla que consulta al mandante; las columnas que muestran son una pregunta abierta para la plataforma (recomendación 3 de la sección 5).
- **El control de acceso con registro de horas** podría transformarse en registro legal de asistencia (art. 33 del Código, ficha 03); no se analizó aquí.

## Relacionado

- [[01-subcontratacion]]
- [[07-datos-personales]]
- [[09-datos-personales-estandar-2027]]
- [[08-contrato-marco-y-alcance-de-la-plataforma]]
- [[2026-12-19-auditoria-de-fichas]]
- [[legajo]]
- [[cambios-propuestos]]
- [[00-indice]]
