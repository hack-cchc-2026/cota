---
tags: [legal, indice, propuesta]
updated: 2026-12-19
---

# Índice legal para el abogado (2026-12-19)

Todo lo que sigue es **propuesta**. Ninguna ficha está confirmada: el marcador `[POR CONFIRMAR CON EL ABOGADO]` sigue en cada una. Donde la auditoría corrige una ficha, vale la auditoría ([[2026-12-19-auditoria-de-fichas]]). Lo que no se pudo verificar está en [[supuestos-pendientes]]. Corte de funciones hoy a las 20:00; cierre de código mañana a las 10:00.

## 1. Lo que cambia hoy

1. **Ley 21.719 rige desde 2027-10-15**, no antes (Ley 21.855, DO 2026-11-23). Hoy rige la Ley 19.628 anterior y la Agencia no puede sancionar antes. Ningún texto puede presentar la ley nueva como exigible hoy.
2. **Sueldo mínimo:** $553.553 es correcto hasta el 2026-12-31, pero se reajusta el 2027-01-01 (el decreto sale a más tardar el 2027-01-15) y el monto menor ($412.938, menores de 18 y mayores de 65) también. Proporcional solo hasta 30 horas. "No apto" por sueldo bajo es política de la plataforma, no ley.
3. **Horas semanales:** 42 desde el 2026-04-26 (no solo "abril") y 40 desde el 2028-04-26. El código debe guardarlo por fecha.
4. **Horas extra:** el repo dice que solo cuentan si están pactadas por escrito. Es incorrecto: sin pacto, las horas trabajadas con conocimiento del empleador igual se pagan (art. 32 inc. 2). Prescriben en 6 meses.
5. **Art. 507 mal citado:** no trata de despidos, solo de la acción por único empleador (art. 3 inc. 4). El sustento de "no intervenir en los despidos" es el art. 183-A inc. 2, y la frase es demasiado amplia: el mandante sí verifica pagos.
6. **"Hasta el término de la obra"** solo vale como contrato por obra (art. 10 bis), con inicio y término determinados. La cláusula 6.2 del marco ata el contrato laboral al plazo del marco: la DT lo rechaza (Ord. 4640/2015) y sugiere injerencia del mandante.
7. **Examen de altura:** la ficha dijo "no existe norma" y fue **prematuro**: no se leyeron el DS 594, el DS 44 ni el compendio de la SUSESO. Queda sin verificar; no se puede afirmar que exista ni que no exista.
8. **Retención y cláusula undécima:** la undécima descuenta multas "de las retenciones", lo que choca con el art. 183-C inc. 3 y borra la prueba de haber retenido. Garantía contractual y retención legal no pueden compartir bolsa.
9. **Antecedentes penales sí quedan guardados hoy:** el filtro busca palabras completas en el nombre del archivo ("CertificadoAntecedentes" o "IMG_001.jpg" pasan) y el modelo ya recibió el archivo. DAT6 queda **bloqueada** hasta rehacerla.
10. **La bienvenida promete más de lo implementado:** "no le pedimos certificado", "ya lo retiramos", "recibe solo lo que necesita" (el mandante ve el legajo completo); omite la transferencia al proveedor del modelo.
11. **"El agente propone, una persona decide" sobrepromete:** el agente hace el veredicto, la bandeja lo muestra ya puesto y solo el ingreso es humano. Falta motivo al discrepar. La bitácora es mutable: "deja constancia" y "quedan registradas" prometen de más.
12. **Jurisprudencia (solo por prensa):** la Corte Suprema habría extendido la nulidad del despido al mandante aunque haya informado y retenido; el texto de pantalla de SUB1 queda incompleto. Además, el contrato marco cl. 3 (180 días desde 2026-11-02) llega al 2027-05-01, no al 30-abr.

## 2. Decisiones que necesito de ti hoy

Las 10 que más pesan antes del corte de las 20:00. La columna "Propuesta" es lo que haremos si no hay objeción.

| N.º | Decisión | Propuesta | Fichas | Consumen |
|---|---|---|---|---|
| 1 | Qué dice la pantalla sobre la protección del registro | Nunca "queda protegido", "está en regla", "vale igual" ni "es legal"; reescribir las frases permitidas 1 y 3 de PLA3 y marcar "pago al acreedor" como criterio jurisprudencial | PLA1, PLA3, SEG3 | textos-app, agente |
| 2 | Veredicto "observado" o "no apto" | Un solo criterio: defecto corregible por anexo (jornada sobre el máximo, sueldo bajo el mínimo) es observado; no apto solo si no hay arreglo (menor de 18 en construcción, sin permiso de trabajo) | JOR1, JOR3, CON3, HAB1 a HAB3 | reglas-de-cruce, examen |
| 3 | Sueldo mínimo | Tres montos por fecha (hasta 2026-12-31, desde 2027-01-01 con decreto pendiente, menores y mayores) y proporcional solo hasta 30 horas | JOR3 | código, examen caso 03 |
| 4 | Horas extra | Eliminar la regla "solo cuentan si están pactadas por escrito"; decir que sin pacto igual se pagan si el empleador las conocía | JOR2 | agente 04 y 07 |
| 5 | "Hasta el término de la obra" y contrato más largo que el marco | Exigir obra determinada con inicio y término; reescribir cl. 6.2 (no atar el contrato laboral al marco); habilitación hasta fin del marco rotulada como control de acceso | CON3, SUB4 | contrato marco, examen casos 05 y 06 |
| 6 | Examen de altura (caso 13) | "Observado" con la restricción visible, sin afirmar que la ley lo exige ni que no lo exige; o incorporarlo al marco o al reglamento especial | HAB3 | examen caso 13 |
| 7 | Antecedentes y régimen de datos | Rechazar el archivo en la subida, no guardarlo ni enviarlo al modelo; rehacer DAT6 y HAB4 con régimen de hoy y de 2027 en dos columnas | DAT6, HAB4, DAT1 | app, agente, textos-app |
| 8 | Bienvenida y "una persona decide" | Recortar los textos a lo implementado; "una persona revisará" solo si hay dueño y plazo; motivo obligatorio al discrepar | DAT3, DAT5, PLA3 | textos-app, app |
| 9 | Retención, undécima y multa de ingreso | Separar garantía de retención legal con orden de imputación; reescribir quinta n.º 6, novena n.º 4 y undécima; multa de ingreso con obligación expresa del contratista (texto de la auditoría, ficha PLA2) | PLA2, SUB2, SUB5 | contrato marco |
| 10 | Firma en el teléfono y lista de papeles | Demo con firma simulada y dicho en pantalla; producción solo con las condiciones de la DT y segundo factor; lista de papeles del legajo según SEG1, con el reglamento interno y el EPP según FIR4 | FIR1, FIR2, SEG1, FIR4 | legajo, textos-app |

## 3. Todas las preguntas abiertas

**Cómo leer las tablas.** Estado: "verificada pendiente" (verificada en LeyChile, pendiente de tu confirmación), "propuesta" (hay puntos sin respaldo verificable) o "bloqueada". Auditoría: "con cambios" salvo DAT6; entre paréntesis, el auditor que más la tocó. Una respuesta ya viene corregida por la auditoría.

### (a) Los seis puntos de la sección 15 de CLAUDE.md

| ID de ficha | Pregunta | Respuesta corta | Estado | Auditoría | Qué decide el abogado | Archivo del repo |
|---|---|---|---|---|---|---|
| 1. FIR1 y FIR2 | ¿Sirve la firma en el teléfono para contratos de trabajo y con qué condiciones? | La ley permite la firma electrónica y la DT acepta la firma simple, pero pesa poco si el trabajador niega haberla firmado. La DT exige autorización expresa y previa, copia automática al correo particular y consulta directa por RUT del empleador, que la plataforma hoy no cumple. | verificada pendiente (criterio DT; Ord. 789/15 sin abrir) | con cambios (seguridad, privacidad) | Si producción exige segundo factor y si se evalúa firma avanzada para el contrato; que la demo diga "simulada" | `agente/instrucciones/06-firma-electronica.md`; CLAUDE.md s. 15 |
| 2. SEG1 | ¿Cuál es la lista definitiva de papeles del legajo y cuáles se exigen al ingreso? | La ley exige la conducta (informar riesgos, entregar EPP y reglamento), no el papel: la hoja firmada es prueba y no debe decirse que la ley la exige. El mandante no firma ninguno de los tres; la hoja firmada sigue valiendo como prueba (DS 44 arts. 15 y 72). | verificada pendiente | con cambios (seguridad) | Lista de obligatorios y condicionales, y quién firma cada papel | `agente/instrucciones/05-documentos-de-ingreso.md`; `lib/reglas/legajo.ts` |
| 3. CON6 | ¿Cuál es el plazo para avisar el término de un contrato? | Coincide con el repo: 3 días hábiles (art. 159 n.º 4 y 5, art. 160), 6 días hábiles (n.º 6) o 30 días de aviso o pago sustitutivo (art. 161), desde la separación, con copia a la Inspección. Si las cotizaciones al último día del mes anterior no están pagadas, el despido no pone término al contrato (no rige para renuncia ni mutuo acuerdo; excepción del art. 162 inc. 7). | verificada pendiente | con cambios (laboral) | Si el agente cuenta el sábado como hábil (propuesta prudente); cuándo recomienda retener | CLAUDE.md s. 15; `agente/instrucciones/09-ausencias-y-termino.md`; `contenido/obra/situaciones/05-despido-sin-comprobante.md` |
| 4. PLA1 (y SEG3, PLA3) | ¿Hasta dónde protege el registro al mandante? | No excluye la responsabilidad: es solidaria (art. 183-B) y pasa a subsidiaria solo si hace efectivos información y retención y paga con lo retenido (183-C y 183-D). El registro prueba qué pidió y qué hizo el mandante, no que el contratista cumplió, y no es la acreditación de la ley. Se mantiene la prohibición de "si el agente dijo que estaba en regla, la responsabilidad es del contratista". | verificada pendiente | con cambios (civil) | Texto exacto de la regla de pantalla; aceptar que "queda protegido" también se prohíbe | CLAUDE.md s. 15; `agente/instrucciones/00-rol-y-limites.md`; `docs/guion-demo.md` |
| 5. SUB2 (y DAT4) | ¿Qué documentos puede ver el mandante al ejercer su derecho de información? | "Monto y estado de cumplimiento", acreditado con el F30-1 o medios idóneos; la DT admite además contratos y liquidaciones (Ord. 5554/2018). No todo el legajo. | verificada pendiente | con cambios (laboral) | Lista de documentos visibles y los tres huecos del filtro de permisos (DAT4) | `agente/instrucciones/08-control-mensual.md`; CLAUDE.md s. 15; `lib/permisos/README.md` |
| 6. DAT2 (y DAT3) | ¿Qué datos van en la solicitud y cuáles solo al contratar? | Va en la dirección correcta (proporcionalidad y supresión de lo precontractual si no hay contrato, ley nueva con vigencia desde 2027-10-15). El número de cuenta bancaria no lo usa ningún cruce y probablemente no debe pedirse; la foto de la cédula conserva todo lo que trae. | verificada pendiente | con cambios (privacidad) | Qué datos pasan a "al contratar" y si se elimina la cuenta bancaria | CLAUDE.md s. 15; `agente/instrucciones/03-ingreso-trabajador-nuevo.md` |

### (b) Los puntos que más pesan en el examen

| ID de ficha | Pregunta | Respuesta corta | Estado | Auditoría | Qué decide el abogado | Archivo del repo |
|---|---|---|---|---|---|---|
| JOR3 | ¿Cuál es el sueldo mínimo y cómo se compara? | $553.553 desde 2026-05-01 (Ley 21.830 art. 1), $412.938 para menores de 18 y mayores de 65; se reajustan desde 2027-01-01. Proporcional solo hasta 30 horas semanales; sobre eso se compara con el íntegro. | verificada pendiente | con cambios (laboral) | Si sueldo bajo el mínimo es "observado" o "no apto"; cómo el código actualiza el monto por fecha | `lib/reglas/fijas.ts`; `examen/casos/03-sueldo-bajo-el-minimo.md` |
| JOR1 | ¿Cuántas horas semanales son el máximo y qué pasa si el contrato lo supera? | 42 horas desde 2026-04-26; 40 desde 2028-04-26; la colación no cuenta. Superar el máximo no anula el contrato: el exceso es extraordinario; se propone "observado" con arreglo por anexo. | verificada pendiente | con cambios (laboral) | Observado o no apto (unificar con JOR3) | `agente/instrucciones/04-validacion-cruzada.md`; `lib/reglas/jornada.ts` |
| CON3 (punto 1) | ¿Es válido "hasta el término de la obra"? | Solo como contrato por obra o faena (art. 10 bis): obra específica y determinada en su inicio y término; "Edificio Torre B" a secas puede ser muy amplio para un pintor. Termina por el art. 159 n.º 5, con 2,5 días por mes si dura un mes o más; si la obra no es finita o se encadenan contratos, es indefinido. | verificada pendiente | con cambios (laboral, civil) | Si se exige hito de inicio y término; cómo se califica el caso | `agente/instrucciones/04-validacion-cruzada.md`; `examen/casos/05` y `06` |
| CON3 (punto 2) | ¿Puede el contrato del trabajador durar más que el contrato marco? | Sí, como contrato de trabajo. Pero la cl. 6.2 del marco que lo ata al plazo del marco la DT la rechaza (Ord. 4640/2015); si el marco termina antes, la obra no concluyó y no aplica el art. 159 n.º 5 (quedan 161, 163 y 168, con solidaridad del mandante). Habilitar solo hasta el fin del marco es control de acceso, no regla laboral. | verificada pendiente | con cambios (civil) | Reescribir cl. 6.2 y si "más largo que el marco" es apto u observado | `agente/instrucciones/04-validacion-cruzada.md`; `lib/reglas/fijas.ts` (`fechas_en_plazo`) |
| CON2 | ¿Qué contenido mínimo lleva el contrato y cuándo hace falta anexo (casos 02 y 09)? | Art. 10: incluye fechas de nacimiento e ingreso y correo; modificaciones por escrito (art. 11). El anexo de cambio de obra no es obligatorio siempre (art. 12); como regla propia puede exigirse sin presentarlo como obligación legal. Se suma el art. 9 bis (registro electrónico en la DT, 15 días). | verificada pendiente | con cambios (laboral) | Si "anexo siempre que el contrato no nombre esta obra" queda como regla de plataforma | `agente/instrucciones/02-ingreso-trabajador-con-contrato.md`; `examen/casos/02` y `09` |
| JOR2 | ¿Cuándo se pueden hacer horas extra y cómo se pactan? | Solo para necesidades temporales, pacto escrito de máximo 3 meses (renovable), hasta 2 horas diarias, recargo 50%. Lo que dice el repo es incorrecto: sin pacto, igual se pagan si el empleador las conocía (art. 32 inc. 2). | verificada pendiente | con cambios (laboral) | Texto nuevo de la regla; sacar "solo cuentan si están pactadas" | `agente/instrucciones/07-control-diario.md`; `04-validacion-cruzada.md` |
| HAB1 | Extranjero sin permiso de trabajo (caso 11) | Pasaporte y RUT provisorio no son permiso (el RUT provisorio, como inferencia, no hecho); el certificado de residencia en trámite habilita solo según subcategoría (DS 296 art. 45). Multa de 1 a 20 UTM hasta 60 a 200 UTM por extranjero; el contrato no se anula. | propuesta | con cambios (seguridad) | Motivo del "no apto" ("no hay documento que acredite que puede trabajar") y documentos que acepta | `agente/instrucciones/04-validacion-cruzada.md`; `examen/casos/propuestos/11` |
| HAB2 | Menor de 18 años (caso 12) | Edad mínima 15; la construcción está prohibida a menores de 18 (Decreto 1 de 2021, art. 4 n.º 31 y n.º 7: decir "Decreto 1 de 2021", no "la ley"). "No apto" sin arreglo por anexo; el motivo no es "no cumple la edad mínima" sino "menor de 18 en construcción". El RUN no sirve para estimar la edad. | verificada pendiente (RUN: propuesta) | con cambios (seguridad) | Texto del motivo del caso 12 y documento aceptado para la fecha de nacimiento | `agente/instrucciones/04-validacion-cruzada.md`; `examen/casos/propuestos/12` |
| HAB3 | Examen de altura (caso 13) | **Sin verificar.** La conclusión de la ficha ("no existe norma") es prematura: no se leyeron el DS 594, el DS 44 (de 2024, no 2023) ni el compendio SUSESO. Los 1,8 m solo constan para menores (Decreto 1); la vigencia la fija el certificado. El veredicto propuesto del caso 13 no cambia. | propuesta | con cambios (seguridad; conclusión derribada) | Observado con restricción visible, o exigirlo por contrato marco o reglamento especial | `agente/instrucciones/05-documentos-de-ingreso.md`; `examen/casos/propuestos/13` |

### (c) El resto de los [POR CONFIRMAR CON EL ABOGADO] de `agente/instrucciones` y `contenido/obra`

| ID de ficha | Pregunta | Respuesta corta | Estado | Auditoría | Qué decide el abogado | Archivo del repo |
|---|---|---|---|---|---|---|
| SUB1 | ¿Qué régimen de responsabilidad tiene el mandante y por qué no intervenir en los despidos? | Solidaria (art. 183-B), subsidiaria si hace efectivos información y retención (183-D). El art. 507 no trata de despidos: el sustento es el 183-A inc. 2; el mandante verifica pagos, pero no decide ni califica la causal. La Corte Suprema (solo prensa) habría extendido la nulidad del despido al mandante. | verificada pendiente | con cambios (laboral) | Cita correcta y redacción de la regla; agregar nulidad y autodespido (art. 171) al texto de pantalla | `agente/instrucciones/00-rol-y-limites.md`; `09-ausencias-y-termino.md` |
| SUB3 | ¿Basta el F30-1 y cómo se cuentan los días cotizados? | No basta: el F30-1 cuadra totales, no días por persona, y no puede ser del mes en curso; hay que pedir planillas y liquidaciones. Una diferencia entre días trabajados y cotizados no es incumplimiento por sí sola; la cotización se mide en renta imponible. | propuesta | con cambios (laboral) | Qué documentos exige además del F30-1; qué diferencias alertan | `agente/instrucciones/08-control-mensual.md`; `contenido/obra/contrato-marco.md` cl. 5 |
| SUB4 | ¿Qué cláusulas del marco son obligatorias y puede exigir más a los trabajadores? | Ninguna es obligatoria por ley. Puede exigir más al contratista (no a los trabajadores), como condición de acceso, y sin fijar la modalidad de plazo. La prórroga firmada antes del vencimiento es lícita; seguir tras el plazo o la segunda renovación vuelve indefinido. | verificada pendiente | con cambios (laboral) | Reescribir cláusulas quinta n.º 6, novena n.º 4 y undécima | `agente/instrucciones/01-contrato-base.md`; `contenido/obra/contrato-marco.md` |
| SUB5 | ¿Qué medidas aplica el mandante si no le entregan documentos y sirve el WhatsApp? | Son cuatro herramientas distintas: retención legal, condición del estado de pago, multa o amonestación, término anticipado. La cl. undécima descuenta multas "de las retenciones" y debe rehacerse. WhatsApp es indicio; para efectos usar correo o carta con acuse. | propuesta | con cambios (laboral, civil) | Qué medida y con qué tope; medio formal de aviso | `agente/instrucciones/11-contratista-no-responde.md`; `contrato-marco.md` cl. 5, 11 y 17 |
| SUB6 | ¿Qué hace el mandante si ve a alguien trabajando sin contrato escrito? | Distinguir si está dentro de los 15 o 5 días para escriturar. El mandante no contrata, no paga ni ordena: deja constancia el mismo día, avisa por escrito, pide antecedentes de pago, aplica el control de acceso y escala. Si dice trabajar por cuenta propia, el agente no califica. | verificada pendiente | con cambios (laboral) | Protocolo y a quién se escala | `agente/instrucciones/07-control-diario.md` |
| CON1 | ¿Cuál es el plazo para escriturar el contrato? | 15 días desde la incorporación, 5 días si es por obra o servicio determinado o de menos de 30 días; multa de 1 a 5 UTM. "Nadie entra sin contrato escrito" es regla de la plataforma, más estricta que la ley. Se suma el art. 9 bis. | verificada pendiente | con cambios (laboral) | Mantener la regla estricta como condición de acceso | `agente/instrucciones/03-ingreso-trabajador-nuevo.md`; `lib/reglas/fijas.ts` (`tiene_contrato`) |
| CON4 | ¿La foto del contrato firmado vale como el PDF o el original? | No: la foto no es el ejemplar que exige el art. 9 inc. 5; es copia que sirve de evidencia (CPC 346 y 348 bis). Exigir foto completa y legible y que el contratista guarde el original. | propuesta | con cambios (civil) | Qué se acepta y el mensaje | `agente/instrucciones/02-ingreso-trabajador-con-contrato.md` |
| CON5 | ¿Un contrato generado por la plataforma lleva cláusulas especiales? | No. Debe cumplir el art. 10 y no dar al mandante poderes de dirección, no contener renuncias de derechos ni mezclar el consentimiento de firma o de privacidad. | propuesta | con cambios (laboral) | Confirmar que no hay cláusula especial | `agente/instrucciones/03-ingreso-trabajador-nuevo.md` |
| CON7 | ¿Cómo se ratifica el finiquito y puede condicionar el mandante el último pago? | Finiquito, renuncia y mutuo acuerdo se ratifican (inspector, ministro de fe, sindicato o trámite electrónico DT, art. 177); finiquito en 10 días hábiles. El mandante no puede obligar al trabajador a firmar; condicionar el último pago o la retención solo a eso deja al contratista en manos del trabajador. | verificada pendiente | con cambios (laboral) | Si el finiquito ratificado es condición del pago | `agente/instrucciones/10-cierre.md`; `09-ausencias-y-termino.md` |
| CON8 | ¿Qué papeles cierran la relación y cuánto se guardan las carpetas? | El cierre es regla de la plataforma. La DT pide 5 años desde la extinción (Ord. 834/2021, obligación del empleador); para el mandante es recomendación, no obligación verificada, y choca con la supresión de datos. | verificada pendiente | con cambios (laboral) | Plazo de conservación del mandante | `agente/instrucciones/10-cierre.md` |
| JOR4 | ¿Sirve la foto del libro de asistencia y qué ve el mandante? | La foto es copia de apoyo, no el registro legal (art. 33). La Res. 38/2024 alcanza a toda plataforma que sirva "directa o indirectamente" para la asistencia: no convertirse en el registro. El mandante ve solo si el contratista da acceso. La tolerancia de 30 minutos no tiene respaldo legal. | propuesta | con cambios (laboral) | Rotular la tolerancia como umbral de aviso | `agente/instrucciones/07-control-diario.md`; `contenido/obra/asistencia-ejemplo.md` |
| SEG2 | ¿Plazo y quién hace la DIAT, y qué debe hacer el mandante? | La hace el empleador dentro de 24 horas de conocido el accidente (DS 101 art. 71 b); si no, también el trabajador, el Comité Paritario, el médico o cualquiera, incluido el mandante. El aviso al mandante nace del reglamento especial (más de 50 trabajadores) o del contrato. La DIAT sola no justifica la ausencia si hay reposo. | verificada pendiente | con cambios (seguridad) | Qué hace el mandante con una DIAT atrasada; qué avisa el agente en un accidente grave | `agente/instrucciones/09-ausencias-y-termino.md`; `contenido/obra/situaciones/04-accidente.md` |
| SEG3 | ¿Qué obligaciones de seguridad tiene el mandante y qué no puede decir la plataforma? | Deber propio de proteger a todos los que trabajan en su obra (art. 183-E); sistema de gestión y reglamento especial sobre 50 trabajadores. Nada se cumple con papeles en la plataforma: no puede decir que protege ni exime. | verificada pendiente | con cambios (seguridad) | Texto de límites | CLAUDE.md s. 2 y 15 |
| SEG4 | ¿Qué se registra de una licencia médica y cómo afecta las cotizaciones? | Solo folio y fechas; nunca diagnóstico ni imagen. El subsidio se reputa cotizado y lo entera la entidad pagadora, pero esa regla es para regímenes fiscalizados por la SUSESO; para AFP rige el DL 3.500 (no leído). Presentación: 2 días hábiles el trabajador y 3 el empleador (SUSESO). | verificada pendiente (con partes sin verificar) | con cambios (seguridad) | Si el mandante ve el folio; plazo que recuerda el agente | `agente/instrucciones/09-ausencias-y-termino.md`; `contenido/obra/situaciones/03-licencia-medica.md` |
| SEG5 | ¿Quién entrega el reglamento interno y cómo? | El empleador (contratista), con 10 o más trabajadores permanentes. El Código dice "ejemplar impreso"; la DT admite entrega digital con condiciones (Ord. 289/2018). El mandante no puede multar a trabajadores. | verificada pendiente | con cambios (seguridad) | Papel o digital (conciliar con FIR4) | `agente/instrucciones/05-documentos-de-ingreso.md`; `lib/reglas/legajo.ts` |
| HAB4 | ¿Se puede pedir certificado de antecedentes y qué hacer con uno subido? | En esta obra no: la DT dice que exigirlo no se ajusta a derecho salvo que sea absolutamente indispensable. Un certificado subido no basta con no leerlo: debe retirarse y no conservarse. Que no se pueda exigir no significa que se pueda negar el trabajo por antecedentes como regla absoluta. Concilia con DAT6. | propuesta (se concilia con DAT6, bloqueada) | con cambios (privacidad, seguridad) | Política de bloqueo y eliminación en la subida | `contenido/obra/situaciones/07-certificado-de-antecedentes.md`; `agente/instrucciones/00-rol-y-limites.md` |
| FIR3 | ¿Puede el contratista aceptar o firmar por el trabajador? | No. "Acto personal" es política, no regla legal (CC 1448 admite representación); el riesgo es que el contratista es la contraparte (CP 197 con 193 n.º 1 y 2). Sin celular, firma en papel; abrir el enlace con el trabajador presente sirve para datos, no para aceptar la firma. | verificada pendiente | con cambios (privacidad) | Confirmar la regla | `agente/instrucciones/03-ingreso-trabajador-nuevo.md`; `06-firma-electronica.md` |
| FIR4 | ¿Qué documentos de ingreso admiten firma electrónica? | Contrato y anexo, sí. Derecho a saber, registro electrónico sin firma. EPP: sin norma verificada. Reglamento: la ficha mandaba papel, pero la DT (Ord. 5758/2015 y 289/2018) admite formato electrónico; hay que reconciliar con SEG1 y SEG5. | propuesta | con cambios (seguridad; premisa derribada) | Papel o electrónico para reglamento y EPP | `agente/instrucciones/05-documentos-de-ingreso.md` |
| FIR5 | ¿Qué valor probatorio tienen WhatsApp, fotos y bitácora? | Documentos electrónicos apreciados por reglas generales; ninguno hace plena prueba. La "sana crítica" es solo laboral (CT 456); en el juicio civil del marco los registros del mandante hacen fe solo en su contra (CC 1704) y valen como presunción (CC 1712; CPC 426). La bitácora hoy es mutable. | propuesta | con cambios (civil) | Si la bitácora pasa a ser inalterable o se recortan los textos | `agente/instrucciones/11-contratista-no-responde.md`; CLAUDE.md s. 15 |
| DAT1 | ¿Qué régimen de datos personales rige hoy? | La Ley 19.628 anterior; la reforma, con sus multas, desde 2027-10-15 (Ley 21.855). Se puede diseñar para el estándar nuevo, no presentarlo como exigible hoy. | verificada pendiente | con cambios (privacidad) | Redacción "(vigencia desde 2027-10-15)" | `contenido/legal/metodo/criterios-por-especialidad.md` |
| DAT3 | ¿En qué bases de licitud se apoya el tratamiento y qué consentimientos van separados? | Contrato, obligación legal e interés legítimo, no consentimiento: la casilla de privacidad es acuse de información. Solo la firma electrónica es aceptación genuina y va aparte. | verificada pendiente | con cambios (privacidad) | Texto de la bienvenida | CLAUDE.md s. 11.2 y 15; `agente/instrucciones/06-firma-electronica.md` |
| DAT4 | ¿Qué ve cada rol y qué datos sensibles toca la plataforma? | Cada rol ve solo lo necesario para su finalidad; el mandante, el estado y el documento completo solo si la verificación lo exige. Hay tres huecos en `lib/permisos/index.ts`: planillas con otras obras, comentarios libres y descuentos que revelan afiliación sindical. | propuesta | con cambios (privacidad) | Lista de documentos visibles (depende de SUB2) y los tres huecos | CLAUDE.md s. 11.1 y 15; `lib/permisos/README.md` |
| DAT5 | ¿Qué roles y obligaciones hay frente a decisiones automatizadas, conservación y "Mis días"? | El veredicto se trata como decisión automatizada aunque una persona firme. El contratista es responsable de los datos de sus trabajadores; la plataforma es encargada y falta el contrato de encargo y la cadena de subencargo (incluye el proveedor del modelo, con transferencia internacional). EIPD probablemente desde 2027-10-15. | propuesta | con cambios (privacidad) | Roles, plazos de conservación, quién revisa y en qué plazo | `agente/instrucciones/00-rol-y-limites.md`; `10-cierre.md` |
| DAT6 | ¿Qué riesgo hay con el certificado de antecedentes y los datos de condenas? | **Bloqueada.** Mide el riesgo con la ley que no rige y omite la exposición de hoy (arts. 4, 9, 10 y 11 antiguos de la Ley 19.628, art. 2 CT, Ord. 628/2017 y 541/24). El archivo se guarda hoy y se envía al modelo; hay que rechazarlo al subir. | bloqueada | no aprueba (privacidad) | Aprobar bloqueo y eliminación; rehacer la ficha en dos columnas (hoy y 2027) | `agente/instrucciones/00-rol-y-limites.md`; `agente/resguardo.ts` |
| PLA2 | ¿Son válidas las multas, la retención y el término anticipado del marco? | Válidas como cláusula penal, eficaces con mora, incumplimiento no atribuible al mandante y aviso real. La multa de ingreso de 2 UF está mal calificada (CC 1538 inc. 2); la garantía y la retención legal no pueden tener dos destinos (cl. 5.6, 9.4 y 11). | verificada pendiente | con cambios (civil) | Reescribir esas cláusulas y la multa de ingreso | `contenido/obra/contrato-marco.md` cl. 5, 9, 11 y 17 |
| PLA3 | ¿Qué dice el aviso legal de la plataforma? | Breve, común a los tres roles: el agente propone y una persona decide (solo si hay dueño y plazo); no reemplaza los certificados ni la asesoría; puede equivocarse; en la demo, firma y mensajes simulados. No promete protección. | propuesta | con cambios (civil) | Texto final y quitar las frases permitidas que prometen de más | `docs/guion-demo.md`; `agente/instrucciones/00-rol-y-limites.md` |
| PLA4 | ¿Qué cláusulas mínimas llevan los términos de uso? | Plataforma propone y la constructora decide; limitación de responsabilidad con tope, sin cubrir dolo ni culpa grave. Un tope de "lo pagado en 12 meses" vale $0 en piloto; las cl. 4 y 14 obligan a contratistas y trabajadores que no firman: sacarlos. | propuesta | con cambios (civil) | Piso del tope, indemnidad y quién es el operador | CLAUDE.md s. 15 |

### Puntos sin ficha propia

| Punto | Dónde nace | Estado | Qué falta |
|---|---|---|---|
| Cuándo es "observado" y cuándo "no apto" en cada regla de cruce | `agente/instrucciones/04-validacion-cruzada.md` | sin ficha: se resuelve en [[reglas-de-cruce]] con el criterio unificado (decisión 2) | Tu decisión |
| Si dos días de ausencia sin justificar tienen efecto legal por sí solos | `agente/instrucciones/09-ausencias-y-termino.md` | sin ficha: no se investigó | Investigar (ver [[supuestos-pendientes]]) |
| Quién más debe firmar cada papel de ingreso (prevencionista, representante del contratista) | `agente/instrucciones/05-documentos-de-ingreso.md` | parcial: SEG1 (conviene que firme quien entrega; la ley no lo exige) y FIR4 (sin norma verificada) | Tu decisión |
| Qué significa "derivar al abogado" sin que el mandante opine sobre la causal | `agente/instrucciones/09-ausencias-y-termino.md` | parcial: CON6 y SUB1 (no suple la carta, no opina) | Definir el protocolo de derivación |

## 4. Mapa de cobertura: cada [POR CONFIRMAR CON EL ABOGADO] y su ficha

Se obtuvo con `grep -rn "POR CONFIRMAR"` sobre `agente` y `contenido/obra`. Ninguno queda sin ficha salvo los de la tabla anterior. `contenido/obra/README.md:112` solo remite a esta lista.

| Archivo | Punto | Ficha |
|---|---|---|
| `00-rol-y-limites.md` | Certificado de antecedentes: si, para qué cargos | HAB4, DAT6 |
| `00-rol-y-limites.md` | Mandante no interviene en despidos (183-A y 507) | SUB1 |
| `00-rol-y-limites.md` | Hasta dónde protege el registro | PLA1 |
| `00-rol-y-limites.md` | Qué documentos ve el mandante | SUB2, DAT4 |
| `01-contrato-base.md` | Cláusulas obligatorias para subcontratación | SUB4 |
| `01-contrato-base.md` | Condiciones más estrictas a los trabajadores | SUB4 |
| `02-ingreso-trabajador-con-contrato.md` | Anexo de cambio de obra, obligatorio siempre o no | CON2 |
| `02-ingreso-trabajador-con-contrato.md` | Qué debe decir el anexo como mínimo | CON2 |
| `02-ingreso-trabajador-con-contrato.md` | Foto del contrato en papel frente al PDF | CON4, FIR5 |
| `03-ingreso-trabajador-nuevo.md` | Plazo para escriturar, obra de pocos días | CON1 |
| `03-ingreso-trabajador-nuevo.md` | El contratista abre el enlace y acepta por el trabajador | FIR3 |
| `03-ingreso-trabajador-nuevo.md` | Datos de la solicitud y datos al contratar | DAT2 |
| `03-ingreso-trabajador-nuevo.md` | Cláusula especial en contrato generado | CON5 |
| `04-validacion-cruzada.md` | Extranjeros: documentos, trámite, multas | HAB1 |
| `04-validacion-cruzada.md` | Menores de 18 en trabajos peligrosos | HAB2 |
| `04-validacion-cruzada.md` | RUN para estimar la edad | HAB2 |
| `04-validacion-cruzada.md` | Máximo de horas semanales y cómo se cuenta | JOR1 |
| `04-validacion-cruzada.md` | Jornada sobre el máximo: observado o no apto | JOR1 |
| `04-validacion-cruzada.md` | Límites y pacto de horas extra | JOR2 |
| `04-validacion-cruzada.md` | "Hasta el término de la obra" | CON3 |
| `04-validacion-cruzada.md` | Observado o no apto en cada regla de cruce | sin ficha (reglas-de-cruce) |
| `04-validacion-cruzada.md` | Contrato más largo que el marco | CON3 |
| `04-validacion-cruzada.md` | Monto del sueldo mínimo y comparación por jornada | JOR3 |
| `04-validacion-cruzada.md` | Sueldo bajo el mínimo: no apto | JOR3 |
| `05-documentos-de-ingreso.md` | Examen de altura física | HAB3 |
| `05-documentos-de-ingreso.md` | Documentos del permiso de un extranjero | HAB1 |
| `05-documentos-de-ingreso.md` | Lista definitiva de papeles del legajo | SEG1 |
| `05-documentos-de-ingreso.md` | Firma electrónica de los tres documentos | FIR4, SEG1, SEG5 |
| `05-documentos-de-ingreso.md` | Quién más firma cada uno | SEG1, FIR4 (parcial) |
| `06-firma-electronica.md` | Firma en el teléfono para contratos | FIR1 |
| `06-firma-electronica.md` | Autorización previa y separada | FIR2 |
| `06-firma-electronica.md` | Copia al correo personal | FIR2 |
| `06-firma-electronica.md` | "Registro inalterable" y acceso de la DT | FIR2, FIR5 |
| `06-firma-electronica.md` | El contratista opera el teléfono | FIR3 |
| `06-firma-electronica.md` | Documentos de ingreso con firma electrónica | FIR4 |
| `07-control-diario.md` | Horas extra | JOR2 |
| `07-control-diario.md` | Foto del libro de asistencia | JOR4 |
| `07-control-diario.md` | Alguien sin contrato escrito | SUB6 |
| `07-control-diario.md` | Cambio de faena por un día y anexo | CON2 |
| `07-control-diario.md` | Qué ve el mandante de la asistencia | JOR4 |
| `08-control-mensual.md` | Cuánto y cuándo retiene el mandante | SUB2 |
| `08-control-mensual.md` | F30-1 o además planillas y liquidaciones | SUB3 |
| `08-control-mensual.md` | Documentos de pago que ve el mandante | SUB2, DAT4 |
| `08-control-mensual.md` | Días cotizados frente a días trabajados | SUB3, SEG4 |
| `09-ausencias-y-termino.md` (tabla, línea 78) | Plazo de aviso cuando no llega la DIAT | SEG2 |
| `09-ausencias-y-termino.md` (tabla, línea 81) | Plazo cuando no llega el finiquito ratificado | CON7 |
| `09-ausencias-y-termino.md` | Contratista único empleador (183-A y 507) | SUB1 |
| `09-ausencias-y-termino.md` | Mandante responde por indemnizaciones (183-B) | SUB1 |
| `09-ausencias-y-termino.md` | Alcance de información y retención (183-C y 183-D) | SUB2 |
| `09-ausencias-y-termino.md` | Cláusula de informar antes de desvincular como intervención | CON6, SUB1 |
| `09-ausencias-y-termino.md` | Despido sin efecto si faltan cotizaciones | CON6 |
| `09-ausencias-y-termino.md` | Ante quién se ratifica el finiquito y plazo | CON7 |
| `09-ausencias-y-termino.md` | Qué significa "derivar al abogado" | sin ficha propia (CON6, SUB1) |
| `09-ausencias-y-termino.md` | Plazos de la carta de despido | CON6 |
| `09-ausencias-y-termino.md` | Qué comprobante de la carta sirve | CON6 |
| `09-ausencias-y-termino.md` | Requisitos de la carta de renuncia | CON7 |
| `09-ausencias-y-termino.md` | Folio y fechas de la licencia ante el mandante | SEG4 |
| `09-ausencias-y-termino.md` | Plazo para presentar la licencia | SEG4 |
| `09-ausencias-y-termino.md` | DIAT: plazo, quién, obligación del mandante | SEG2 |
| `09-ausencias-y-termino.md` | Accidente grave: aviso a la autoridad y suspensión | SEG2 |
| `09-ausencias-y-termino.md` | Dos días de ausencia sin justificar | sin ficha |
| `09-ausencias-y-termino.md` | Qué hace el mandante si no llega la carta | CON6 |
| `09-ausencias-y-termino.md` | Plazo del finiquito y si el mandante lo pide | CON7 |
| `10-cierre.md` | Papeles obligatorios para cerrar | CON8 |
| `10-cierre.md` | Exigir finiquito y condicionar pago y retención | CON7 |
| `10-cierre.md` | Ante quién se ratifica y si la renuncia lo exige | CON7 |
| `10-cierre.md` | Cuánto se guardan las carpetas y quién las ve | CON8, DAT5 |
| `11-contratista-no-responde.md` | Medidas por no entregar documentación | SUB5, PLA2 |
| `11-contratista-no-responde.md` | WhatsApp como constancia | SUB5, FIR5 |
| `contenido/obra/situaciones/04-accidente.md` | Mandante se entera el viernes | SEG2 |
| `contenido/obra/situaciones/04-accidente.md` | Plazo de la DIAT y quién | SEG2 |
| `contenido/obra/situaciones/05-despido-sin-comprobante.md` | Lo del despido en subcontratación | SUB1, CON6, CON7 |
| `contenido/obra/situaciones/05-despido-sin-comprobante.md` | Plazo de la carta según causal | CON6 |
| `contenido/obra/situaciones/05-despido-sin-comprobante.md` | Si el comprobante no llega nunca | CON6, SUB2 |
| `contenido/obra/situaciones/07-certificado-de-antecedentes.md` | Si se puede pedir certificado | HAB4 |
| `contenido/obra/situaciones/07-certificado-de-antecedentes.md` | Criterio de obra sobre discriminación | HAB4, DAT6 |
| `contenido/obra/situaciones/07-certificado-de-antecedentes.md` | Qué hacer con un certificado ya subido | HAB4, DAT6 |

## 5. Enlaces

**Las 8 fichas**

- [[01-subcontratacion]] (SUB1 a SUB6)
- [[02-contrato-y-termino]] (CON1 a CON8)
- [[03-jornada-asistencia-sueldo]] (JOR1 a JOR4)
- [[04-seguridad-accidentes-licencias]] (SEG1 a SEG5)
- [[05-habilitacion-extranjeros-menores-altura-antecedentes]] (HAB1 a HAB4)
- [[06-firma-electronica-y-prueba]] (FIR1 a FIR5)
- [[07-datos-personales]]
- [[09-datos-personales-estandar-2027]] (lo exigible hoy frente al estándar de diseño desde 2027-10-15; manda sobre la ficha 07 en diseño) (DAT1 a DAT6)
- [[2026-12-19-desvinculacion-y-prorroga]] (revisión de la desvinculación y de los anexos de prórroga que entraron a main; corrige `desvinculacion.json` y pide cambios de código)
- [[documentos-derecho-de-informacion]] (la lista corta de qué papeles se necesitan para el derecho de información, en tres niveles; vale sobre la comparativa si se contradicen)
- [[comparativa-informacion-retencion]] (lo estrictamente necesario para el derecho de información y retención, dato por dato, frente a lo que hoy pide y muestra la plataforma)
- [[08-contrato-marco-y-alcance-de-la-plataforma]] (PLA1 a PLA4)

**Auditoría:** [[2026-12-19-auditoria-de-fichas]]

**Archivos hermanos** (los escriben otros agentes hoy; pueden no existir todavía)

- [[cambios-propuestos]]: cambios que las fichas piden a código, agente y contenido de otras áreas.
- [[veredictos]]: criterio de "observado" y "no apto".
- [[legajo]]: lista de papeles del legajo.
- [[reglas-de-cruce]]: reglas de cruce entre el marco y el contrato del trabajador.
- [[textos-app/]]: textos de pantalla.

**Pendientes de verificación:** [[supuestos-pendientes]]

## Relacionado

- [[supuestos-pendientes]]
- [[2026-12-19-auditoria-de-fichas]]
- [[plantilla-ficha]]
- [[criterios-por-especialidad]]
