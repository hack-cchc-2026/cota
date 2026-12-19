---
tags: [legal, cambios-propuestos]
updated: 2026-12-19
---

# Cambios propuestos a otras áreas (consolidado y depurado con la auditoría)

Nada de esto está aplicado. Son propuestas para el dueño de cada área, reunidas desde la sección "Cambios propuestos" de las 8 fichas de `contenido/legal/normas/` y depuradas con `contenido/legal/auditorias/2026-12-19-auditoria-de-fichas.md`. Donde la auditoría corrige a una ficha, vale la auditoría. Ninguna ficha está confirmada: todo lleva `[POR CONFIRMAR CON EL ABOGADO]`, aunque no se repita en cada línea. Los números de línea son los del repo al 2026-12-19 y se mueven si se edita el archivo; busque el texto actual.

## Cómo leer este archivo

- **Área dueña** (según `CLAUDE.md`, sección 4): agente (`agente/*.ts`, `lib/reglas/`, `examen/*.ts`), plataforma (`app/`, `lib/permisos/`, `prisma/`, textos de pantalla, `CLAUDE.md`) y obra (`contenido/obra/`, `agente/instrucciones/`, casos del examen, guion de la demo). Al final, los pendientes del área legal, que no pasan por otra persona.
- **Prioridad:** (A) antes del corte de las 20:00 de hoy: cambia veredictos del examen, afirma algo falso en pantalla o es un riesgo de responsabilidad. (B) antes del cierre de mañana. (C) hoja de ruta.
- **Estado de la auditoría:** RESISTE (la auditoría la confirmó), CORREGIDO (la auditoría cambió la propuesta de la ficha; aquí va la versión corregida), NUEVO (lo pide la auditoría), SIN AUDITAR (ningún auditor lo cubrió; sigue como propone la ficha), DEPENDE DE DAT6 (no aplicar el fundamento hasta rehacer DAT6).
- Después de editar `contenido/obra/contrato-marco.md` o `lib/reglas/`, correr el examen: el examen carga el contrato marco y comprueba, entre otras cosas, "30 de abril de 2027" (`examen/marco.ts:82` y `:132`).

## Resumen por área

| Área dueña | (A) antes de las 20:00 | (B) antes del cierre de mañana | (C) hoja de ruta | Total |
|---|---|---|---|---|
| Agente | AGA | AGB | AGC | AGT |
| Plataforma | PLA | PLB | PLC | PLT |
| Obra | OBA | OBB | OBC | OBT |
| **Total** | TA | TB | TC | TT |

Pendientes del área legal (no cuentan arriba): 3, al final.

## Lo que la auditoría derribó o dejó sin base (no aplicar)

Estas propuestas estaban en las fichas y no se trasladan:

- **Examen de altura (ficha 05, HAB3), cuatro cambios:** pasar la fila de altura de `04-validacion-cruzada.md` a "observado con restricción"; cambiar "mutual" por "organismo de salud reconocido" en `05-documentos-de-ingreso.md`; pasar el caso `examen/casos/propuestos/13-fachadas-sin-examen-de-altura.md` de `no_apto` a `observado`; agregar la exigencia en la cláusula décima del marco. La conclusión de HAB3 ("no existe norma que exija examen de altura física") es prematura: la ficha no leyó el DS 594, el DS 44 ni el compendio de la SUSESO. Queda NO VERIFICADO y el caso 13 mantiene `no_apto`.
- **Papel obligatorio para el reglamento interno (ficha 06, FIR4, cambio 7):** la premisa de que el art. 156 se modificó después de 2015 no está respaldada. La Dirección del Trabajo concluyó en 2015 (Ord. 5758) y en 2018 (Ord. 289) que el reglamento puede entregarse en formato electrónico. Se reemplaza por OB-B15.
- **"Hash del archivo en cada Firma" (ficha 06, cambio 12):** `FirmaElectronica.huella` ya existe (`prisma/schema.prisma:439`). Solo queda pendiente lo de la bitácora (PL-C1).
- **"Detección por contenido antes de leer" (ficha 07, cambio 7):** es circular, porque para detectar por contenido hay que leer. Se reemplaza por AG-A1 y AG-B8.
- **"Hoy el agente recomienda retener el estado de pago por no llegar la carta" con "estimación del monto" (ficha 02, cambio 15):** el agente no calcula sueldos ni finiquitos (`08-control-mensual.md:37`) y el art. 183-C solo cubre remuneraciones, cotizaciones e indemnizaciones. Se reemplaza por OB-A5.
- **"El mandante verifica pagos" como deber (ficha 01, cambio 1):** verificar pagos es un derecho del mandante (art. 183-C), no un deber. Se corrige en OB-A3.
- **"Quien no cumple su parte queda en evidencia" y "cada parte queda protegida":** la segunda frase está prohibida por la ficha 08 (ver PL-A5).

---

# AGENTE

## Prioridad A

### AG-A1 · Detectar el certificado de antecedentes por el nombre, sin exigir palabras completas
- **Archivo:** `agente/resguardo.ts:19` (y el comentario de `:10`).
- **Actual:** `export const sonAntecedentes = (nombre: string) => contieneFrase(nombre, 'antecedentes')` y, en `:10`, "De un certificado de antecedentes no se guarda nada: lo ve una persona, caso a caso."
- **Propuesto:** `export const sonAntecedentes = (nombre: string) => normalizar(nombre).includes('ANTECEDENTE')` (importar `normalizar` de `../lib/reglas/texto`). Comentario: "De un certificado de antecedentes no se registra ningún dato en la ficha: lo ve una persona, caso a caso. Un archivo cuyo nombre no lo delata puede haber llegado al lector antes de saberse qué era."
- **Por qué:** `contieneFrase` busca palabras completas y falla con "CertificadoAntecedentes", "antecedente" o "IMG_001.jpg": el archivo queda en el almacén y el modelo ya lo recibió. El comentario actual afirma más de lo que el código hace.
- **Origen:** ficha 07, DAT6.
- **Auditoría:** RESISTE (hallazgo de código). La justificación legal de DAT6 queda DEPENDE DE DAT6; este arreglo no depende de ella.

### AG-A2 · Mensaje de edad: la edad mínima de admisión es 15 años
- **Archivo:** `lib/reglas/fijas.ts:360`.
- **Actual:** `'No cumple la edad mínima para la faena. No se arregla con un anexo.'`
- **Propuesto:** `'Es menor de 18 años: la faena de construcción está prohibida a menores de 18. No se arregla con un anexo.'` (el veredicto `no_apto` no cambia; la regla sigue sin guardar la edad ni la fecha de nacimiento).
- **Por qué:** la edad mínima de admisión es 15 años (Código del Trabajo art. 13 b); lo prohibido es la construcción a menores de 18 (Decreto 1 de 2021, art. 4 n.º 31 y n.º 7). Decir "edad mínima" es falso para un joven de 16 y se muestra en pantalla.
- **Origen:** ficha 05, HAB2. **Auditoría:** RESISTE; la auditoría pide además decir "Decreto 1 de 2021" y no "la ley" donde se cite la fuente.

### AG-A3 · Decisión pendiente: "observado" o "no apto" para defectos corregibles por anexo
- **Archivos:** `lib/reglas/fijas.ts:326` (sueldo bajo el mínimo: "Si lo es, no apto") y `:346` (jornada sobre el máximo: "si no, observado"); `examen/casos/03-sueldo-bajo-el-minimo.md` (veredicto esperado `no_apto`).
- **Hallazgo:** hoy un sueldo bajo el mínimo es `no_apto` y una jornada ilegal es `observado`; ambos se corrigen por anexo. La auditoría pide unificar el criterio.
- **Propuesta mínima (no cambia veredictos del examen):** no tocar el código hasta que el abogado decida. Documentar el criterio actual en `04-validacion-cruzada.md` (ver OB-B14): sueldo bajo el mínimo es `no_apto` porque vulnera un derecho irrenunciable ya pagado mal; jornada sobre el máximo es `observado` porque se corrige por anexo antes de que se trabaje.
- **Alternativa:** ambos `observado`. Cambiaría el veredicto esperado del caso 03 (lo decide el área legal; los veredictos esperados son suyos).
- **Origen:** fichas 02 y 03. **Auditoría:** CORREGIDO (criterio inconsistente señalado por los auditores). `[POR CONFIRMAR CON EL ABOGADO]`

## Prioridad B

### AG-B1 · Máximo semanal: tabla por fecha en lugar de constante
- **Archivo:** `lib/reglas/jornada.ts:3-4`.
- **Actual:** `// Máximo semanal desde el 26 de abril de 2026, según obra. Falta que legal lo confirme.` y `export const HORAS_SEMANALES_MAXIMAS = 42`.
- **Propuesto (comentario):** `// Ley 21.561, art. primero transitorio: 44 horas hasta el 25 de abril de 2026; 42 desde el 26 de abril de 2026; 40 desde el 26 de abril de 2028. Pendiente de confirmar por el abogado.` Guardar como tabla por fecha de revisión; el valor de hoy (42) no cambia.
- **Origen:** ficha 03, cambio 1. **Auditoría:** RESISTE (42 horas desde 2026-04-26).

### AG-B2 · Colación y comprobaciones de jornada
- **Archivo:** `lib/reglas/jornada.ts:41-46` (`horasSemanales`).
- **Actual:** resta una hora si el texto dice "una hora de colación", sin mirar si es "no imputable".
- **Propuesto:** restar la colación solo si el texto dice que no es imputable a la jornada; si dice "imputable" o no la menciona, no restar y generar la pregunta. Leer los minutos solo en la misma frase que "colación". Agregar comprobaciones: máximo 10 horas por día (art. 28), 5 a 6 días de trabajo por semana (art. 28) y colación mínima de 30 minutos (art. 34). Correr el examen antes de dejarlo: puede mover algún veredicto de jornada.
- **Origen:** ficha 03, cambio 2. **Auditoría:** SIN AUDITAR.

### AG-B3 · Ingreso mínimo: comentario y tabla de tres montos
- **Archivo:** `lib/reglas/fijas.ts:43-45`.
- **Actual:** `// Ingreso mínimo mensual desde el 1 de mayo de 2026 (Ley 21.830). Se reajusta el 1 de enero de 2027. Falta que legal confirme el monto y cómo se compara en jornada parcial.` y `SUELDO_MINIMO = 553_553`.
- **Propuesto (comentario):** `// Ley 21.830, art. 1: $553.553 desde el 1 de mayo de 2026 (mayores de 18 y hasta 65 años); $412.938 para menores de 18 y mayores de 65 (art. 2). El art. 6 reajusta también el monto menor; el decreto del reajuste sale a más tardar el 15 de enero de 2027: actualizar los tres montos con ese decreto. Jornada de 30 horas o menos: proporcional; más de 30 horas: íntegro. Pendiente de confirmar por el abogado.` Guardar como tabla con fecha de inicio. El monto de hoy no cambia.
- **Origen:** ficha 03, cambio 3. **Auditoría:** CORREGIDO (la ficha no decía que el reajuste de 2027 depende de un decreto ni que alcanza también al monto menor).

### AG-B4 · Mensaje de sueldo bajo el mínimo
- **Archivo:** `lib/reglas/fijas.ts:326`.
- **Actual:** `¿Es mensual y por jornada completa? Si lo es, no apto. Si es por día, a trato o por jornada parcial, observado.`
- **Propuesto:** `¿Es el sueldo base mensual y la jornada pasa de 30 horas semanales? Si lo es, no apto. Si la jornada es de 30 horas o menos, se compara en proporción y queda observado hasta revisión. Si es por día o a trato, observado y se revisa al cierre de mes.` No debe cambiar el veredicto del caso 03 (contrato de 41 horas). Ver AG-A3 sobre el criterio observado o no apto.
- **Origen:** ficha 03, cambio 4. **Auditoría:** RESISTE (proporcional solo hasta 30 horas).

### AG-B5 · Mensaje de "no hay contrato"
- **Archivo:** `lib/reglas/fijas.ts:127`.
- **Actual:** `'No hay un contrato de trabajo legible en el legajo.'`
- **Propuesto:** `'No hay un contrato de trabajo escrito y legible en el legajo.'` (no decir que el contrato no existe).
- **Origen:** ficha 02, CON1 (cambio 7). **Auditoría:** RESISTE.

### AG-B6 · Plazo fijo de más de un año
- **Archivo:** `lib/reglas/fijas.ts` (regla `fechas_en_plazo`, líneas 252-297).
- **Actual:** compara el plazo con el contrato marco.
- **Propuesto:** agregar que un contrato a plazo fijo de más de un año (dos para gerentes o personas con título profesional o técnico) queda observado (art. 159 n.º 4).
- **Origen:** ficha 02, CON3 (cambio 9). **Auditoría:** CORREGIDO (el n.º 4 del art. 159 incluye a los técnicos; la ficha decía solo "profesionales con título"). No afecta a ningún caso del examen (el marco dura 180 días).

### AG-B7 · El lector no extrae datos de nómina que no se necesitan
- **Archivo:** `agente/lector.ts:71`.
- **Actual:** "La nacionalidad, la fecha de nacimiento, el pasaporte, el estado civil, la salud y los antecedentes no van en datos [...]"
- **Propuesto:** agregar: "Tampoco extraigas ni guardes cuotas sindicales, pensiones alimenticias, préstamos ni afiliación sindical de las liquidaciones."
- **Origen:** ficha 07, DAT2 (cambio 8). **Auditoría:** SIN AUDITAR.

### AG-B8 · Si resulta ser un certificado de antecedentes después de leerlo
- **Archivos:** `agente/lecturas.ts` y `agente/resguardo.ts:27` (rama `acredita.tipo === 'antecedentes'`).
- **Actual:** se descarta la ficha; el archivo queda en el almacén (`Documento.ruta`).
- **Propuesto:** cuando el lector devuelve `antecedentes`, eliminar el archivo del almacén, no registrar su contenido, dejar en la bitácora solo el hecho (sin contenido) y avisar al administrador de obra. No afirmar en ningún texto que "no se envía al modelo": cuando el nombre no lo delata, el modelo ya lo recibió.
- **Origen:** ficha 07, DAT6 (cambios 3 y 7). **Auditoría:** CORREGIDO (se descarta la "detección por contenido antes de leer"; queda el borrado posterior) y DEPENDE DE DAT6 en el fundamento legal.

### AG-B9 · Comentario de `legajo.ts`
- **Archivo:** `lib/reglas/legajo.ts:3-4`.
- **Actual:** "La lista definitiva la confirma legal en contenido/legal/legajo.md."
- **Propuesto:** agregar: "Cada papel es la constancia de una obligación del empleador (DS 44 de 2024, arts. 15 y 56; EPP: Ley 16.744 art. 68 y DS 594 art. 53, citados en SEG1; la ficha FIR4 no los halló, por confirmar). Ver contenido/legal/normas/04-seguridad-accidentes-licencias.md." Si se agrega la capacitación de prevención (DS 44 art. 16), solo cuando el abogado lo confirme.
- **Origen:** ficha 04, cambio 5. **Auditoría:** CORREGIDO (incoherencia SEG1 y FIR4 sobre Ley 16.744 art. 68 y DS 594 art. 53; el DS 40 está derogado y el decreto vigente es el DS 44, vigente desde 2025-02-01).

## Prioridad C

### AG-C1 · Más datos del art. 10 en `contrato_completo`
- **Archivo:** `lib/reglas/fijas.ts` (`pedirDato`, `:172-186`) y campos que lee `agente/lector.ts`.
- **Propuesto:** evaluar pedir nacionalidad, domicilio, correo electrónico, fecha de nacimiento y fecha de ingreso (art. 10 n.º 2 incluye fecha de nacimiento y correo), como "observado", sin guardar la fecha de nacimiento en la ficha.
- **Advertencia:** los contratos de los casos 01 a 10 no traen fecha de nacimiento ni correo; agregar la regla ahora pasaría todos a "observado" y mueve el examen. Dejar para después del corte, junto con los contratos de ejemplo (`examen/casos/*`).
- **Origen:** ficha 02, CON2 y CON5 (cambios 8 y 13). **Auditoría:** RESISTE (el art. 10 n.º 2 incluye fecha de nacimiento y correo).

### AG-C2 · Cierre de mes: sueldo pagado contra el mínimo
- **Archivo:** `agente/mes.ts` y `lib/reglas/mes.ts`.
- **Propuesto:** agregar al cierre del mes la revisión de que lo pagado como sueldo base no sea menor al mínimo vigente a la fecha del mes que se cierra (tabla de AG-B3).
- **Origen:** ficha 03, cambio 13. **Auditoría:** SIN AUDITAR.

### AG-C3 · Días con licencia en el cruce días trabajados contra cotizados
- **Archivo:** `lib/reglas/mes.ts`.
- **Propuesta:** no dar por cotizado automáticamente un día con subsidio por licencia. El art. 22 del DFL 44 limita esa regla a afiliados a regímenes fiscalizados por la Superintendencia de Seguridad Social; para quienes cotizan en una AFP rige otra norma (DL 3.500), que no se leyó. Comparar con SUB3 (días de asistencia, días de planilla con licencia y otros códigos, renta imponible de planilla frente a liquidación).
- **Origen:** fichas 01 (SUB3) y 04 (SEG4). **Auditoría:** NUEVO (alcance del art. 22 DFL 44).

---

# PLATAFORMA

## Prioridad A

### PL-A1 · `avisarAlEmpleador` sobrescribe la constancia
- **Archivo:** `app/trabajador/acciones.ts:64` (`tx.aviso.upsert`); lo mismo en `:425`, `:472` y `:484`.
- **Actual:** `upsert` con la misma `clave`: `update: { asunto, texto, leidoEn: null }`. Un segundo aviso borra el texto del primero y el marcador de lectura.
- **Propuesto:** conservar el texto anterior. Opción preferida: antes del `upsert`, insertar una fila en `Bitacora` con el texto exacto de cada aviso (la clave sigue evitando duplicar un evento reintentado). Opción alternativa: crear una fila de `Aviso` por cada ocurrencia, con `clave` distinta (por ejemplo `${aviso.clave}:${Date.now()}`), perdiendo la idempotencia ante reintentos.
- **Por qué:** los textos de pantalla y de la ficha dicen "deja constancia" y "queda registrado"; hoy la constancia puede pisarse. Hasta que esto cambie, aplicar también PL-A3 y PL-A4.
- **Origen:** ficha 06, FIR5 (cambio 11). **Auditoría:** RESISTE (hallazgo de código: `avisarAlEmpleador` sobrescribe con `upsert` y la bitácora es mutable).

### PL-A2 · "Todo en regla" en pantalla
- **Archivos:** `app/_ui/consecuencia.ts:72`; `app/_ui/Tablero.tsx:156-157`; `lib/dia/puerta.ts:76`.
- **Actual:** "Tienen todo en regla." / `${nombres} tiene todo en regla para entrar.` (y el `.replace(/^Tienen? todo en regla\. /, "")`) / "Sus documentos están en regla, pero falta que el administrativo apruebe su ingreso."
- **Propuesto:**
  - `consecuencia.ts:72`: "`${varios ? "Tienen" : "Tiene"} sus documentos revisados y sin observaciones.`"
  - `Tablero.tsx:156-157`: título "`${nombres} ${una ? "tiene" : "tienen"} sus documentos revisados y sin observaciones.`" y cambiar la expresión regular a `/^Tienen? sus documentos revisados y sin observaciones\. /`.
  - `puerta.ts:76`: "Sus documentos fueron revisados y no tienen observaciones, pero falta que el administrativo apruebe su ingreso."
- **Por qué:** la regla de escritura prohíbe "está en regla": la plataforma lee documentos y propone; no certifica cumplimiento (PLA1, frases prohibidas: "cumple la ley", "trabajador en regla").
- **Origen:** ficha 08, PLA1 y PLA3. **Auditoría:** RESISTE (frases prohibidas).

### PL-A3 · Textos de consentimiento: no prometer lo que no existe
- **Archivo:** `lib/carpeta/textos.ts:14-15` (`firma_electronica`) y `:22-23` (`privacidad`). Cambiar también `VERSION_DE_TEXTOS` (`:9`).
- **Actual (firma):** "Puedes firmar tu contrato y tus documentos desde aquí, sin papel. Si aceptas, cada documento que firmes queda guardado con la fecha y la hora, y recibes una copia en tu carpeta y en tu correo." / "No es obligatorio. Si prefieres firmar en papel, díselo a tu empleador: vale lo mismo y no cambia nada de tu trabajo."
- **Propuesto (firma):** "Puede firmar su contrato y sus documentos de ingreso desde su teléfono. Es una firma electrónica simple: se anota la fecha y la hora, y se envía una copia a su correo personal. Necesitamos un correo personal, no uno de la empresa." / "No es obligatorio. Si prefiere firmar en papel, avíselo a su empleador. Puede cambiar de idea antes de firmar cada documento." / "En esta demostración la firma es simulada."
- **Actual (privacidad):** "Para tu ingreso a la obra se guardan tu nombre, tu RUT, tu teléfono, tu correo y los documentos de tu contrato. Los ve tu empleador. La constructora ve solo los documentos laborales que necesita para comprobar que tu contrato está en regla." / "Otros contratistas no ven nada tuyo. Puedes pedir que se corrija un dato equivocado."
- **Propuesto (privacidad):** "Para su ingreso a la obra se guardan su nombre, su RUT, su teléfono, su correo y los documentos de su contrato. Su empleador es [nombre del contratista]. La constructora [nombre del mandante] puede ver los documentos de su contrato y de sus cotizaciones. [POR CONFIRMAR CON EL ABOGADO: alcance exacto de lo que ve la constructora; ver PL-B4.]" / "Un programa lee sus documentos y propone un resultado. El programa lo opera un proveedor externo, que puede estar fuera de Chile. La decisión de dejarlo ingresar a la obra la toma una persona de la constructora." / "Se anota la fecha, la hora, la dirección IP y el navegador desde donde usted entra." / "Otros contratistas no ven sus datos. Para consultas: [correo del responsable, por definir]."
- **Qué se sacó y por qué:** "vale lo mismo" (la ficha prohíbe afirmar equivalencia mientras el abogado no confirme); "queda guardado sin posibilidad de cambiarlo" (la bitácora es mutable; la huella existe en la firma pero no la cadena de la bitácora); "La constructora ve solo lo que necesita" (el mandante ve hoy el legajo completo, ver PL-B4); "tu contrato está en regla"; "Puedes pedir que se corrija un dato" (es un derecho de la ley nueva, vigencia desde 2027-10-15; hoy rige el texto antiguo de la Ley 19.628); "No le pedimos certificado de antecedentes" y "ya lo retiramos" (no hay borrado ni bloqueo en la subida, ver AG-B8 y PL-B7); "una persona revisará cualquier propuesta" (sin dueño ni plazo). Se agregó la transferencia al proveedor del modelo y el registro de IP, que el texto anterior omitía.
- **Origen:** fichas 06 (FIR2, cambio 9), 07 (DAT3, cambio 9), 08 (PLA3). **Auditoría:** CORREGIDO. En la auditoría, "El agente propone, una persona decide" sobrepromete: el agente hace solo el veredicto y las solicitudes de corrección, y solo el ingreso es humano; por eso el texto dice "propone un resultado" y nombra la decisión humana (el ingreso) y no una revisión de todo.

### PL-A4 · "Te queda la constancia en tu carpeta"
- **Archivo:** `app/trabajador/dias/page.tsx:92`.
- **Actual:** "Le llega a la constructora, no a tu empleador. Te queda la constancia en tu carpeta."
- **Propuesto:** "Le llega a la constructora, no a su empleador. Puede ver su aviso en su carpeta."
- **Por qué:** esa "constancia" es una fila de `Aviso` que un segundo reclamo sobrescribe (`acciones.ts:484-488`). Se puede volver a "constancia" cuando se corrija PL-A1.
- **Origen:** ficha 06, FIR5. **Auditoría:** CORREGIDO ("deja constancia" y "queda registrado" prometen de más con la bitácora mutable).

### PL-A5 · "Cada parte queda protegida por el mismo registro"
- **Archivo:** `CLAUDE.md:97-98` (archivo compartido: avisar al grupo).
- **Actual:** "Cada parte queda protegida por el mismo registro. Quien no cumple su parte queda en evidencia."
- **Propuesto:** "Las partes ven el mismo registro de lo revisado. Lo que falta queda a la vista de quien debe corregirlo."
- **Por qué:** "queda protegida" es una de las frases prohibidas (PLA1): cumplir información y retención solo convierte la responsabilidad solidaria en subsidiaria; el registro no es certificado ni reemplaza el pago al trabajador.
- **Origen:** ficha 08, PLA1. **Auditoría:** RESISTE.

## Prioridad B

### PL-B1 · "Queda registrada" en pantallas de decisión y corrección
- **Archivos:** `app/propuestas/page.tsx:135` y `app/contratista/ficha/page.tsx:123`.
- **Actual:** "La decisión queda registrada a tu nombre [...]" / "La corrección queda registrada y el agente vuelve a cruzar el día."
- **Propuesto:** "Se anota quién decidió y cuándo [...]" / "Se anota quién hizo la corrección, cuándo y el motivo, y el agente vuelve a cruzar el día."
- **Origen:** ficha 08, PLA3 (autoexamen). **Auditoría:** CORREGIDO ("quedan registradas" promete de más mientras la bitácora sea mutable).

### PL-B2 · Aviso común de la plataforma (versión corregida)
- **Archivo:** pie común de `app/` (el área decide el componente) y primer ingreso. Hoy no existe.
- **Propuesto:** "**Antes de usar la plataforma.** La plataforma lee documentos, los compara y propone resultados. Las decisiones sobre ingresos, multas y retenciones las toma una persona de su empresa. No decide sobre contratos de trabajo ni despidos. Lo que usted ve es una ayuda de revisión. No reemplaza la asesoría de un abogado ni los certificados que exige la ley. La plataforma puede equivocarse: revise siempre con el documento original. Si un resultado no calza con la realidad, una persona autorizada puede corregirlo y escribir el motivo. Se anota quién hizo la corrección y cuándo."
- **Líneas por rol:** constructora: "Antes de aprobar un ingreso, enviar un aviso o decidir una multa o retención, revise la evidencia que se muestra. La decisión es suya." Contratista: "Las observaciones son propuestas de revisión. Si no está de acuerdo, puede responder. Su respuesta le llega a la constructora." Trabajador: "Aquí puede ver sus documentos y los días que le registraron. Si algo no calza, marque "no calza". Su aviso le llega a la constructora."
- **Solo en la demostración:** "Demostración. La firma, los mensajes, el control de acceso y las planillas son simulados. Las personas, las empresas y los datos son inventados. Esta firma no tiene validez como firma de un contrato de trabajo."
- **Qué se sacó:** "una persona lo revisará" y "una persona de la constructora las revisará" (sin dueño ni plazo); "quedan registradas".
- **Origen:** ficha 08, PLA3. **Auditoría:** CORREGIDO.

### PL-B3 · Aviso fijo del informe de derecho de información y mensaje de legajo incompleto
- **Archivos:** informe de derecho de información y panel del mandante (`app/`, por ubicar).
- **Propuesto (aviso fijo):** "Esta plataforma ordena los papeles laborales de los trabajadores de sus contratistas y muestra lo que falta. No verifica que la obra cumpla las normas de seguridad ni reemplaza las obligaciones que la ley impone a la constructora como empresa principal. Las decisiones las toma una persona." Nunca: "protege al mandante", "queda cubierto", "libera de responsabilidad".
- **Propuesto (legajo incompleto):** "Falta la constancia firmada de [papel]." (la propuesta de la ficha agregaba "Es la prueba de que usted cumplió su obligación con el trabajador"; se saca: un papel presente no prueba que la entrega ocurrió).
- **Origen:** ficha 04, SEG3 y SEG1 (cambio 7). **Auditoría:** CORREGIDO.

### PL-B4 · Qué documentos ve el mandante
- **Archivo:** `lib/permisos/index.ts:13-24` (`DOCUMENTOS_DEL_MANDANTE`) y `:68-92` (`deMandante`); `lib/permisos/README.md`.
- **Actual:** el mandante ve los tipos `contrato_marco`, `contrato_trabajo`, `anexo`, `papel_legajo`, `asistencia`, `planilla_pago`, `planilla_cotizaciones`.
- **Propuesto:** aplicar la matriz de DAT4: la imagen de la cédula y el comentario libre de "no calza" quedan fuera del alcance del mandante; las planillas de pago y de cotizaciones se muestran solo con las filas de su obra. Si no alcanza a hacerse, PL-A3 ya no promete "solo lo que necesita".
- **Origen:** ficha 07, DAT4 (cambio 5). **Auditoría:** RESISTE (el mandante ve el legajo completo y la ficha lo confirma como brecha).

### PL-B5 · No pedir cuenta bancaria
- **Archivos:** `prisma/schema.prisma:417-419` (`banco`, `tipoCuenta`, `numeroCuenta`) y `app/trabajador/contratacion/page.tsx:67-80`.
- **Propuesto:** quitar los tres campos o justificar su uso con una función concreta. Hoy ningún cruce los usa. Si se quita de `schema.prisma`, requiere migración y avisar al dueño de `prisma/`.
- **Origen:** ficha 07, DAT2 (cambio 6). **Auditoría:** RESISTE (probablemente no debe pedirse).

### PL-B6 · Pantalla de bienvenida: dos tarjetas
- **Archivos:** `app/trabajador/bienvenida/page.tsx` y `Consentimiento.tipo = privacidad`.
- **Actual:** "aceptar la firma digital y la política de privacidad, por separado".
- **Propuesto:** dos tarjetas con casilla propia, ninguna marcada de antemano ni condicionada a la otra: (1) aviso de privacidad, con el texto de PL-A3, etiquetada en el registro como "acuse de información" (no es un consentimiento); (2) firma desde el teléfono, con el texto de PL-A3, opcional, con el botón "Prefiero firmar en papel". Si el contratista abre el enlace por el trabajador, no registrar la aceptación de firma electrónica y pasar a papel.
- **Origen:** fichas 07 (DAT3, cambio 9) y 06 (FIR3, cambio 5). **Auditoría:** CORREGIDO. El texto de la tarjeta 1 de la ficha ("no le pedimos certificado", "pedir que los corrijan") y el de la tarjeta 2 ("sin posibilidad de cambiarlo") no se usan; el motivo de papel es que el contratista es la contraparte (Código Penal arts. 193 y 197), no que la firma sea un acto personal por ley (el Código Civil art. 1448 admite representación).

### PL-B7 · Subida de documentos: antecedentes (depende de rehacer DAT6)
- **Archivos:** `lib/documentos.ts:68` (recepción del lote) y formulario de carga en `app/`.
- **Propuesto:** si el nombre del archivo es un certificado de antecedentes (misma detección que AG-A1), no aceptar la subida, no guardar el archivo y avisar al administrador de obra con el texto: "La plataforma no revisa ni guarda certificados de antecedentes. Si la obra necesita uno, lo decide una persona. Hemos avisado al administrador de obra." Que el tipo "certificado de antecedentes" no exista en el formulario de carga.
- **Origen:** fichas 07 (DAT6, cambio 7) y 05 (HAB4). **Auditoría:** DEPENDE DE DAT6. DAT6 "NO APRUEBA": mide el riesgo con la ley que no rige y omite la exposición de hoy (arts. 4, 9, 10 y 11 antiguos de la Ley 19.628, art. 2 del Código del Trabajo, Ord. 628/2017 y 541/24 de la DT). La conducta (rechazar en la subida) puede aplicarse como medida de prudencia; el texto de pantalla no debe citar el art. 25 de la ley nueva.

### PL-B8 · "Firma digital" por "firma electrónica"
- **Archivo:** `CLAUDE.md:559` (archivo compartido).
- **Actual:** "Bienvenida: aceptar la firma digital y la política de privacidad, por separado."
- **Propuesto:** "Bienvenida: aceptar la firma electrónica (como propuesta, hasta que el abogado confirme) y recibir el aviso de privacidad, por separado."
- **Origen:** ficha 06, cambio 13. **Auditoría:** RESISTE (Ley 19.799 usa "firma electrónica").

### PL-B9 · `CLAUDE.md`, sección 15 y sección 2
- **Archivo:** `CLAUDE.md:633-649` (sección 15) y `:102` (sección 2). Archivo compartido: avisar al grupo.
- **Cambios:**
  1. Nueva viñeta en sección 15: "**Régimen de datos personales.** La Ley 21.719 rige desde el 15 de octubre de 2027 (Ley 21.855, publicada el 23 de noviembre de 2026). Hasta entonces rige el texto anterior de la Ley 19.628. Ningún texto de la plataforma presenta la ley nueva como exigible hoy." (Hoy `CLAUDE.md` no menciona la fecha; no hay nada que corregir allí, solo agregar.)
  2. Viñeta "Solicitud y contrato por separado" (`:646-648`): agregar "El número de cuenta bancaria no se pide en la plataforma salvo que una función lo use. El correo personal se pide solo si el trabajador elige firma electrónica."
  3. Viñeta "El plazo para avisar el término de un contrato" (`:640`): agregar "Verificado en LeyChile, pendiente de confirmar: tres días hábiles desde la separación (art. 159 n.º 4 y 5; art. 160), seis para caso fortuito, 30 días de anticipación para necesidades de la empresa; copia a la Inspección del Trabajo en el mismo plazo. Ver `contenido/legal/normas/02-contrato-y-termino.md`."
  4. Sección 2, `:102-103`: reemplazar "que su reglamento interno esté aprobado" por "que su sistema de seguridad funcione" (desde el DS 44, vigente desde 2025-02-01, el reglamento interno no requiere aprobación previa).
  5. Viñeta "Hasta dónde protege el registro" (`:643-644`): mantener y remitir a `contenido/legal/normas/08-contrato-marco-y-alcance-de-la-plataforma.md` una vez confirmada.
- **Origen:** fichas 07 (cambios 1 y 2), 02 (cambio 5), 04 (cambio 6), 06 (cambio 14), 08. **Auditoría:** RESISTE (régimen temporal verificado; DS 44; plazos de término).

### PL-B10 · Lista de documentos que ve el mandante en `CLAUDE.md`
- **Archivo:** `CLAUDE.md:529-531`.
- **Actual:** "El mandante ve los documentos que la ley le permite pedir para ejercer su derecho de información, no todo lo que el trabajador subió."
- **Propuesto:** agregar: "Hasta decisión del abogado: F30-1, planillas de cotizaciones, liquidaciones o comprobantes de pago, contratos y anexos, avisos de término y finiquitos, y registro de asistencia. Nada más sin decisión del abogado."
- **Origen:** ficha 01, cambio 7. **Auditoría:** CORREGIDO (verificar pagos es un derecho del mandante, art. 183-C, no un deber).

### PL-B11 · Comentario sobre firmar en papel
- **Archivo:** `app/trabajador/acciones.ts:123`.
- **Actual:** `/** Prefiere firmar en papel: vale lo mismo, y queda anotado para su empleador. */`
- **Propuesto:** `/** Prefiere firmar en papel: queda anotado para su empleador. */`
- **Origen:** ficha 06, FIR2. **Auditoría:** RESISTE.

## Prioridad C

### PL-C1 · Bitácora de solo inserción y cadena de huellas
- **Archivos:** `prisma/schema.prisma:691` (`Bitacora`) y servidor.
- **Propuesta:** (1) permiso de base de datos de solo inserción para el usuario de la aplicación; (2) cada fila guarda la huella (hash) de la anterior, y la cadena se ancla periódicamente fuera de la base (fechado de un prestador acreditado, Ley 19.799 art. 5; el prestador no se revisó); (3) separar la fila "propuso" (agente) de la fila "aprobó" (persona), con el texto que vio al decidir; (4) quién y desde dónde (IP, navegador); (5) exportación verificable por un perito; (6) plazo de conservación y acceso por rol.
- **Nota:** el hash del archivo firmado ya existe (`FirmaElectronica.huella`, `:439`); no repetirlo. Hasta que esto exista, ningún texto dice "inalterable", "queda como prueba" ni "constancia legal".
- **Por qué:** en el juicio civil del contrato marco, los registros del propio mandante hacen fe solo en su contra (Código Civil art. 1704) y valen como presunción (art. 1712; CPC 426): la bitácora no prueba a favor del mandante. La "sana crítica" es solo laboral (Código del Trabajo art. 456).
- **Origen:** ficha 06, FIR5 (cambio 12). **Auditoría:** CORREGIDO.

### PL-C2 · Bandeja de aprobación: anclaje y motivo al discrepar
- **Archivo:** pantallas de aprobación de ingreso en `app/` (por ubicar).
- **Propuesta:** no mostrar el veredicto ya puesto antes de que la persona mire la evidencia (sesgo de anclaje); motivo obligatorio cuando la persona discrepa del agente; medir la tasa de aprobación sin cambios; registrar qué texto vio la persona al decidir.
- **Origen:** ficha 07, DAT5. **Auditoría:** NUEVO (hallazgo alto: "propone una persona decide" sobrepromete).

### PL-C3 · Segundo factor antes de firmar
- **Propuesta:** código enviado al correo personal del trabajador antes de firmar (la demo lo simula).
- **Origen:** ficha 06, FIR1. **Auditoría:** SIN AUDITAR.

### PL-C4 · Consulta directa de la DT por RUT del empleador
- **Propuesta:** definir cómo la plataforma da a la Dirección del Trabajo la consulta directa por RUT del empleador y el envío automático a la casilla particular, cuando el empleador es el contratista y la plataforma es del mandante. La fuente es de segunda mano (Dictamen 789/15 no abierto).
- **Origen:** ficha 06, cambio 4. **Auditoría:** RESISTE (los requisitos de la DT), con la fuente sin leer.

### PL-C5 · Roles de datos: responsable, encargado y subencargado
- **Propuesta:** el contratista es responsable de los datos de sus trabajadores; la plataforma y el proveedor del modelo son encargado y subencargado, con transferencia internacional. No hay contrato de encargo ni cadena de subencargo. Redactarlo con el abogado antes de usar datos reales. Hasta la vigencia de la ley nueva (2027-10-15) rigen los arts. 4 y 11 antiguos de la Ley 19.628.
- **Origen:** ficha 07 (DAT1). **Auditoría:** NUEVO (hallazgo alto 4).

### PL-C6 · Conservación y eliminación programada
- **Propuesta:** plazo de conservación de carpetas cerradas de al menos cinco años desde el término de los servicios (Ord. 834 de 2021 de la DT y plazo de cobro de cotizaciones; prescripción en el Código del Trabajo art. 510). Al vencer, avisar al administrador de obra y que una persona autorice eliminar o anonimizar. Regla del agente en OB-B19.
- **Origen:** ficha 02 (CON8, cambio 14) y 01 (cambio 6). **Auditoría:** SIN AUDITAR (el plazo es propuesta; el Ord. 834 no se leyó en su texto).

---

# OBRA

## Prioridad A

### OB-A1 · Contrato marco, cláusula undécima: ingreso sin aprobación, aviso, descargos y destino de las multas
- **Archivo:** `contenido/obra/contrato-marco.md:177-193`.
- **Actual (`:179`):** "El Mandante puede aplicar las siguientes medidas, previo aviso escrito:"
- **Propuesto:** "El Mandante puede aplicar las siguientes medidas, previo aviso escrito enviado al correo [●] designado por el Contratista, que tiene 5 días hábiles para presentar sus descargos:"
- **Actual (`:183-184`):** "2. **Multa de 2 UF por trabajador y por día**, si una persona trabaja en la Obra sin ingreso aprobado."
- **Propuesto:** "2. **Multa de 2 UF por persona y por día**, con un tope de [●] UF por persona, si el Contratista incumple la obligación de la cláusula sexta, número 4. No hay multa si el Contratista acredita autorización del personal del Mandante."
- **Actual (`:192-193`):** "Las multas se descuentan del estado de pago siguiente, del último estado de pago o de las retenciones."
- **Propuesto:** "Las multas se descuentan del estado de pago siguiente, del último estado de pago o de la retención de garantía de la cláusula quinta, número 5. Nunca se descuentan de lo retenido para pagar a los trabajadores o a las instituciones previsionales (cláusula quinta, número 6)."
- **Actual (`:187-190`, multa por atraso):** "con un tope del 10 % del precio."
- **Propuesto:** "con un tope del 10 % del precio sin IVA, es decir, $18.650.000. La multa es por el simple retardo y no se suma a la indemnización de perjuicios por el mismo atraso. Se aplica una sola multa por el atraso más largo, no una por cada piso." (ajustar al criterio del constructor).
- **Texto de referencia de la auditoría (literal):** "El Contratista no hará ingresar ni permanecer en la Obra a persona sin ingreso aprobado. Multa: 2 UF por persona y día, tope [●] UF por persona, previo aviso al correo [●] y 5 días hábiles de descargos. No hay multa si el Contratista acredita autorización del personal del Mandante." La obligación negativa va en la cláusula sexta, número 4 (OB-B5); la multa, aquí.
- **Por qué:** el control de acceso lo tiene el mandante (Código Civil arts. 1546 y 1552); el art. 1538 inc. 2 exige una obligación negativa del contratista y la cláusula 6.4 actual describe un acto del mandante. La falta de descargos no se lee contra el mandante por sí sola (art. 1566 es subsidiario), pero sin plazo de descargos la multa es vulnerable. Pena e indemnización no se acumulan sin pacto expreso (art. 1543). La cláusula actual descuenta multas "de las retenciones", lo que consume lo que el art. 183-C manda pagar al trabajador y borra la prueba de haber hecho efectiva la retención.
- **Origen:** fichas 08 (PLA2) y 01 (cláusula undécima). **Auditoría:** CORREGIDO y NUEVO (cláusula de ingreso de 2 UF; undécima).

### OB-A2 · Contrato marco, cláusulas quinta n.º 6 y novena n.º 4: retención legal y garantía
- **Archivo:** `contenido/obra/contrato-marco.md:94-96` y `:161-163`.
- **Actual (quinta n.º 6):** "Si el Contratista no entrega los documentos del número 3, o si de ellos resulta que hay trabajadores con días trabajados sin cotizar, el Mandante puede **retener del estado de pago** el monto necesario para cubrir esas obligaciones, mientras no se regularicen."
- **Propuesto:** "6. Si el Contratista no acredita el pago de las obligaciones de dar que consten adeudadas a los trabajadores que prestaron servicios en la Obra (remuneraciones, cotizaciones previsionales e indemnizaciones), el Mandante puede retener del estado de pago, conforme al artículo 183-C del Código del Trabajo, hasta el monto adeudado por el período en que prestaron servicios en la Obra. Si la Dirección del Trabajo notifica una infracción, la retención alcanza a las remuneraciones, cotizaciones previsionales e indemnizaciones que esa infracción señale. Lo retenido se destina a pagar a los trabajadores o a las instituciones previsionales acreedoras, y se informa al Contratista. Si el Contratista acredita el pago antes de que el Mandante pague, se libera la retención."
- **Actual (novena n.º 4):** "En ejercicio de sus derechos de información y de retención, el Mandante puede retener del estado de pago, o de la retención de garantía, lo que el Contratista deba a sus trabajadores por el tiempo que prestaron servicios en la Obra."
- **Propuesto:** "4. En ejercicio de sus derechos de información y de retención, el Mandante puede retener lo que el Contratista deba a sus trabajadores por el tiempo que prestaron servicios en la Obra. Orden de imputación: (1) lo adeudado a los trabajadores o a las instituciones previsionales se paga primero, del estado de pago; (2) si no alcanza, de la retención de garantía de la cláusula quinta, número 5; (3) las multas de la cláusula undécima se descuentan solo de lo que quede después de (1). El Mandante devuelve lo no aplicado."
- **Por qué:** el art. 23 del Decreto 319 se aplica en dos supuestos distintos (a) infracción notificada por la DT: el límite "solo remuneraciones, cotizaciones e indemnizaciones"; (b) el contratista no acredita: se retienen las obligaciones de dar adeudadas, con tope en lo debido. No prohíbe una garantía contractual: lo que está mal es que una misma bolsa tenga dos destinos (la cláusula 9.4 usa la garantía como retención legal; la 5.6 retiene "por no entregar documentos", y el art. 23 exige "no acreditar" el cumplimiento).
- **Origen:** fichas 01 (cambio 2, SUB2 y SUB5) y 08 (PLA2). **Auditoría:** CORREGIDO. `[POR CONFIRMAR CON EL ABOGADO]`

### OB-A3 · Quitar la cita del art. 507
- **Archivos:** `agente/instrucciones/00-rol-y-limites.md:85-87` y `:73`; `agente/instrucciones/09-ausencias-y-termino.md:129-131`.
- **Actual:** "Que el mandante no debe intervenir en los despidos del contratista para no ser considerado empleador directo (se citan los artículos 183-A y 507 del Código del Trabajo)." (`00`); "(artículos 183-A y 507 del Código del Trabajo)" (`09`).
- **Propuesto (`00`):** "El mandante no ejerce facultades de empleador sobre los trabajadores del contratista ni decide, ordena o califica sus despidos. Respaldo: arts. 3, 7, 8 y 183-A del Código del Trabajo y criterio de la Dirección del Trabajo (Ord. 4958/2018 y 800/2017). El art. 507 no es el sustento: regula la acción por "único empleador" (art. 3 inc. 4). El mandante puede verificar pagos (cotizaciones, finiquito e indemnizaciones): es un derecho que le da el art. 183-C, no un deber." (`09`): "(el art. 183-A, inc. 2, del Código del Trabajo: si se incumplen sus requisitos, el empleador es el dueño de la obra)".
- **Origen:** fichas 01 (cambio 1) y 08. **Auditoría:** RESISTE (el art. 507 no trata de despidos), con la corrección de que verificar pagos es un derecho.

### OB-A4 · Cotizaciones del despido: "hasta el último día del mes anterior", no "hasta su último día"
- **Archivos:** `agente/instrucciones/09-ausencias-y-termino.md:58-59`, `:80`, `:116-118` y `:138-139`.
- **Actual (`:58-59`):** "2. **Las cotizaciones del trabajador pagadas hasta su último día.** Si no están pagadas, el despido puede no producir efecto."
- **Propuesto:** "2. **El estado de pago de las cotizaciones del trabajador.** Para el efecto del despido por las causales del art. 159 n.º 4, 5 y 6 y del art. 160, la ley exige tener pagadas las cotizaciones hasta el último día del mes anterior al del despido (art. 162 inc. 5). No rige para renuncia ni mutuo acuerdo. El agente revisa además todos los meses del trabajador en la obra, porque el mandante puede responder por ellos." (El art. 162 inc. 7 tiene una excepción para una deuda menor o igual al 10 % o a 2 UTM: leer su texto antes de citarla.)
- **Actual (`:80`):** "Hay despido y las cotizaciones no están pagadas hasta el último día | Lista los meses o días sin pagar. Recomienda retener ese monto"
- **Propuesto:** "Hay despido y faltan cotizaciones por pagar | Lista los meses o días sin pagar y propone retener el monto que consta en el documento (ver OB-A5)".
- **Actual (`:116-118`, mensaje al contratista):** "...cotizaciones pagadas hasta su último día y, cuando esté, el finiquito ratificado."
- **Propuesto:** "...la constancia de pago de sus cotizaciones y, cuando esté, el finiquito ratificado."
- **Actual (`:138-139`):** "Que el despido puede no producir efecto si las cotizaciones no están pagadas hasta el último día."
- **Propuesto:** "El efecto del despido sin las cotizaciones pagadas hasta el último día del mes anterior al del despido (art. 162 inc. 5); no rige para renuncia ni mutuo acuerdo."
- **Origen:** fichas 02 (CON6, cambio 1) y 01 (SUB1, SUB3). **Auditoría:** RESISTE (art. 162) y NUEVO (inc. 7).

### OB-A5 · Retención: solo lo adeudado y destinada a pagar al acreedor
- **Archivos:** `agente/instrucciones/08-control-mensual.md:28`, `:32`; `09-ausencias-y-termino.md:62-63`, `:79`; `10-cierre.md:31`, `:46`; `11-contratista-no-responde.md:29`; `docs/guion-demo.md:24` (OB-B25).
- **Cambios:**
  - `08:28`: de "Si no llegan, recomienda retener el estado de pago y avisa al mandante" a "Si no llegan, avisa al administrador de obra. El contrato marco permite retener solo lo adeudado a los trabajadores que el contratista no acredite haber pagado."
  - `08:32`: de "**Propone** una retención, con el monto y su cálculo. Decide el administrador de obra" a "**Propone** una retención por el monto que consta en el documento que la respalda (el agente no calcula sueldos). Lo retenido se paga al trabajador o a la institución previsional. Decide el administrador de obra."
  - `09:62-63`: de "Si falta alguno, el agente **recomienda al administrador de obra retener** el monto correspondiente del estado de pago o de la retención de garantía. Decide el administrador." a "Si falta alguno, el agente **avisa al administrador de obra** y, si hay una deuda con el trabajador o con su institución previsional, **propone una retención** por ese monto del estado de pago. Lo retenido se destina a pagar al acreedor. Decide el administrador, con el abogado si hay dudas."
  - `09:79` (no llega el comprobante de la carta): de "A las 48 horas recomienda retener" a "A las 48 horas avisa al administrador de obra y recomienda derivar al abogado. No propone retención por este motivo: la retención del art. 183-C solo cubre deudas de remuneraciones, cotizaciones e indemnizaciones."
  - `10:31` y `10:46`: de "recomienda retener el monto correspondiente del estado de pago o de la retención de garantía" a "propone retener el monto que consta en los papeles, del estado de pago; la retención de garantía sigue la cláusula quinta, número 5".
  - `11:29`: de "recomienda retener el estado de pago" a "propone al administrador de obra retener lo adeudado a los trabajadores que el contratista no acredite haber pagado (art. 183-C)".
- **Origen:** fichas 02 (cambio 15), 01 (cambios 3 y 4), 08. **Auditoría:** CORREGIDO. El Decreto 319 art. 23 limita la retención legal a obligaciones de dar adeudadas; "pago al acreedor" no es requisito del art. 183-D, es un deber del art. 183-C inc. 3, y que su omisión vuelva solidaria la responsabilidad es jurisprudencia no leída.

### OB-A6 · Horas extra: no exigir pacto escrito para que existan
- **Archivo:** `agente/instrucciones/04-validacion-cruzada.md:56`.
- **Actual:** "Pasan el máximo. Las horas extra solo cuentan si están pactadas por escrito"
- **Propuesto:** "Pasan el máximo legal vigente (42 horas desde el 26 de abril de 2026, sin contar la colación). Las horas sobre la jornada pactada son extraordinarias aunque no haya pacto escrito, si el empleador las conocía (art. 32 inc. 2); el pacto escrito dura como máximo tres meses."
- **Origen:** ficha 03, cambio 5. **Auditoría:** RESISTE: "lo que dice el repo es incorrecto".

### OB-A7 · Accidente: la DIAT sola no justifica la ausencia si hay reposo
- **Archivos:** `agente/instrucciones/09-ausencias-y-termino.md:24`, `:34-36`, `:78`, `:96`; `contenido/obra/situaciones/04-accidente.md:21-24`, `:43`, `:47-51`.
- **Actual (`09:34-36`):** "**Accidente:** con la DIAT recibida, deja la ausencia justificada."
- **Propuesto:** "**Accidente:** con la DIAT recibida, deja registrado el accidente. Si hay orden de reposo, deja la ausencia justificada hasta la fecha de la orden con la orden recibida, y antes de que vuelva pide el alta laboral. Si no hay reposo, no justifica la ausencia por la DIAT: la ausencia posterior sigue abierta. La DIAT sola prueba la denuncia, no el reposo."
- **Actual (`09:24`, motivo):** "Denuncia en la mutual (DIAT)". **Propuesto:** "Denuncia en la mutual (DIAT), orden de reposo si la hay, y alta laboral al regreso".
- **Actual (`09:78`):** `[POR CONFIRMAR CON EL ABOGADO]` (plazo). **Propuesto:** "Recordatorio a las 24 horas. El reglamento da 24 horas desde que el empleador conoció el accidente (DS 101, art. 71 b); la ley dice "inmediatamente" (Ley 16.744, art. 76). `[POR CONFIRMAR CON EL ABOGADO]` cuál se muestra."
- **Actual (`09:96`):** "eso lo ve la mutual." **Propuesto:** "eso lo resuelve el organismo administrador (la mutual, el IST o el ISL)."
- **Actual (`situaciones/04:24`):** "5. Con la DIAT recibida, dejar la ausencia justificada." **Propuesto:** "5. Con la DIAT y la orden de reposo recibidas, dejar la ausencia justificada hasta la fecha de la orden. Antes de que vuelva, pedir el alta laboral."
- **Agregar en "Qué debe hacer" (`09` y `situaciones/04`):** "Pregunta al contratista cuándo supo del accidente y deja la fecha en la bitácora."
- **Agregar en "Qué no debe hacer" (`situaciones/04:40-45`):** "Decir que el contratista incumplió la ley; solo dejar las fechas."
- **Origen:** ficha 04, SEG2 (cambios 2 y 3). **Auditoría:** CORREGIDO (la ficha no distinguía el caso sin reposo ni explicaba "inmediatamente" frente a 24 horas). Se mantiene: DIAT dentro de 24 horas de conocido el accidente (DS 101 art. 71 b).

### OB-A8 · Menor de 18: no decir "edad mínima"
- **Archivos:** `agente/instrucciones/00-rol-y-limites.md:56`; `agente/instrucciones/04-validacion-cruzada.md:59`, `:64-65`, `:99`.
- **Actual (`00:56`):** "De un menor de edad, solo 'no cumple edad mínima para la faena': no su edad."
- **Propuesto:** "De un menor de edad, solo 'menor de 18: faena prohibida': no su edad. Se evita 'edad mínima' porque la edad mínima de admisión al empleo es 15 años."
- **Actual (`04:59`):** "Por la fecha de nacimiento del contrato o por su RUN, es menor de 18: la faena de construcción es un trabajo peligroso"
- **Propuesto:** "Por la fecha de nacimiento escrita en un documento (contrato o cédula), es menor de 18: la ley prohíbe los trabajos de la construcción a menores de 18 años (Decreto 1 de 2021). Si no hay fecha de nacimiento, observado y se pide. No se estima la edad por el RUN."
- **En `04:64-65`:** cambiar 'no cumple edad mínima para la faena' por 'menor de 18: faena prohibida'.
- **Origen:** ficha 05, HAB2 (cambios 2 y 7). **Auditoría:** CORREGIDO (decir "Decreto 1 de 2021", no "la ley").

## Prioridad B

### OB-B1 · Contrato marco, cláusula tercera: el plazo de 180 días
- **Archivo:** `contenido/obra/contrato-marco.md:50-57`.
- **Hallazgo:** 180 días corridos desde el 2026-11-02 llegan al 2027-05-01, no al 30 de abril (son 179 días si no se cuenta el primero). Un día de diferencia puede dar pie a la multa diaria por permanencia (cláusula undécima, n.º 2: ningún trabajador permanece en la Obra después del término).
- **Propuesto:** "La faena comienza el **2 de noviembre de 2026** y termina el **30 de abril de 2027**, ambos días incluidos." y mantener "El plazo es de 180 días corridos" solo si se agrega "contando el día de inicio". No cambiar las fechas: el examen busca "30 de abril de 2027".
- **Origen:** ficha 08, PLA2 (marco cl. 3). **Auditoría:** NUEVO.

### OB-B2 · Contrato marco, quinta n.º 2, 3 y 5
- **Archivo:** `contenido/obra/contrato-marco.md:77-79`, `:80-86`, `:89-93`.
- **n.º 2**: actual: "**El estado de pago no se tramita sin el certificado F30-1 del mes anterior.**" Propuesto: "...sin el certificado F30-1 del último mes cuyas cotizaciones ya vencieron. Para el mes en curso se entregan la planilla de cotizaciones y la nómina." (el F30-1 no puede ser del mes en curso).
- **n.º 3**: actual: "el certificado de antecedentes laborales y previsionales (F30) vigente". Propuesto: agregar "(es un antecedente informativo y no acredita por sí solo el cumplimiento)". El F30-1 cuadra totales, no días por trabajador: la cuarta viñeta (nómina con días trabajados) sigue siendo la fuente para comparar días.
- **n.º 5**: actual: "contra la recepción conforme del trabajo y los finiquitos de todos los trabajadores del Contratista que prestaron servicios en la Obra". Propuesto: "contra la recepción conforme del trabajo, el finiquito de quienes dejaron de trabajar para el Contratista y el certificado F30-1 sin deuda por todo el período de servicio en la Obra, o el certificado de cumplimiento de la Inspección del Trabajo del período de la Obra, y a más tardar [N] meses desde la recepción definitiva."
- **Origen:** fichas 01 (cambio 2; SUB2, SUB3, SUB4) y 08. **Auditoría:** RESISTE (el F30-1 no puede ser del mes en curso y cuadra totales; el F30 es certificado de antecedentes).

### OB-B3 · Contrato marco, sexta n.º 2 y n.º 4: ingreso y duración del contrato de trabajo
- **Archivo:** `contenido/obra/contrato-marco.md:108-113` y `:119-120`.
- **Actual (`:112`):** "una fecha de inicio y una duración que queden dentro del plazo de este contrato;"
- **Propuesto:** "una fecha de inicio; la duración y la modalidad del contrato de trabajo las decide el Contratista;" y agregar: "La plataforma solo habilita el acceso a la Obra hasta el término de este contrato (cláusula tercera)."
- **Por qué:** atar el contrato laboral al plazo del marco lo rechaza la DT (Ord. 4640/2015) y sugiere injerencia (art. 183-A inc. 2). Si el marco termina antes de que concluya la obra, no aplica el art. 159 n.º 5 y quedan los arts. 161, 163 y 168, con solidaridad del mandante.
- **Actual (`:119-120`):** "4. El ingreso de cada trabajador lo aprueba el administrativo de obra del Mandante. Sin esa aprobación no se entrega credencial ni se permite el acceso."
- **Propuesto:** "4. El administrativo de obra aprueba el ingreso a la Obra cuando están los documentos exigidos; es un control de acceso y no la aprobación de la contratación. Sin esa aprobación no se entrega credencial ni se permite el acceso. El Contratista no hará ingresar ni permanecer en la Obra a persona sin ingreso aprobado."
- **Origen:** fichas 01 (cambio 2, SUB4), 02 (CON3) y 08. **Auditoría:** CORREGIDO.

### OB-B4 · Contrato marco, séptima y octava: control de acceso, no registro de asistencia
- **Archivo:** `contenido/obra/contrato-marco.md:126-127` y `:142-144`.
- **Actual (`:126-127`):** "1. Los trabajadores del Contratista registran su entrada y su salida en el control de asistencia de la Obra."
- **Propuesto:** "1. Los trabajadores del Contratista registran su entrada y su salida en el control de acceso de la Obra. Ese control es del Mandante y no reemplaza el registro de asistencia que el Contratista debe llevar como empleador (art. 33 del Código del Trabajo). Si el Contratista lo autoriza, el Mandante puede consultarlo en modo lectura."
- **Cláusula octava, n.º 3:** agregar, si se quiere mantener la tolerancia: "Se admite marcar hasta 30 minutos antes de la entrada o después de la salida como margen de acceso a la Obra; no es un registro de la jornada."
- **Origen:** ficha 03 (cambios 9 y 10). **Auditoría:** CORREGIDO (un control de acceso de la obra es lícito; el riesgo aparece si pasa a ser registro legal de asistencia; la tolerancia de 30 minutos no tiene respaldo legal).

### OB-B5 · Contrato marco, novena n.º 2 y n.º 3
- **Archivo:** `contenido/obra/contrato-marco.md:153-160`.
- **Actual (n.º 2):** "Con el aviso entrega el respaldo de la causal y las cotizaciones previsionales del trabajador al día."
- **Propuesto:** "Con el aviso entrega la constancia de pago de las cotizaciones y, cuando corresponda, la copia del aviso a la Dirección del Trabajo. El Mandante no revisa si la causal es justa."
- **Actual (n.º 3):** "las cotizaciones del trabajador pagadas hasta su último día de trabajo;"
- **Propuesto:** "el estado de pago de las cotizaciones del trabajador; las del último mes se acreditan cuando venzan;" (el art. 162 inc. 5 exige hasta el último día del mes anterior al del despido; las del mes en curso vencen al mes siguiente).
- **Origen:** fichas 01 (cambio 2, SUB1 y SUB3) y 02. **Auditoría:** RESISTE.

### OB-B6 · Contrato marco: notificaciones y causales de término
- **Archivo:** `contenido/obra/contrato-marco.md:195-202` (duodécima) y la cláusula decimoséptima.
- **Duodécima, actual:** "Las comunicaciones del día a día se hacen por la plataforma de la Obra y por mensajes al teléfono que cada parte informe."
- **Propuesto:** agregar "Los avisos formales de la cláusula undécima se hacen al correo electrónico y al domicilio que cada parte designa en este contrato; los mensajes por teléfono son un medio operativo."
- **Decimoséptima:** agregar plazo de subsanación (por ejemplo 5 días hábiles) salvo para el no pago repetido; definir "repetida" (por ejemplo, tres veces en 30 días); fijar un monto mínimo para la causal 3; y, si se quiere esa consecuencia, "no entregar la documentación de la cláusula quinta tras dos requerimientos escritos" como causal.
- **Origen:** fichas 01 (cambio 2, SUB5) y 08. **Auditoría:** RESISTE (ambigüedades que se leen contra el mandante, art. 1566).

### OB-B7 · Contrato marco: derecho de repetir
- **Archivo:** `contenido/obra/contrato-marco.md` (nueva cláusula o cierre de la novena).
- **Propuesto:** "Si el Mandante paga a un trabajador o a una institución previsional una obligación del Contratista, queda subrogado en los derechos del acreedor y puede cobrar al Contratista lo pagado, o descontarlo del estado de pago o de la retención de garantía, previo aviso al correo designado."
- **Por qué:** el derecho de repetir existe (Código del Trabajo art. 183-C "pagar por subrogación"; Código Civil arts. 1522 y 1610 n.º 3); la ficha lo marcaba como no verificado.
- **Origen:** ficha 08. **Auditoría:** NUEVO (hallazgo alto). `[POR CONFIRMAR CON EL ABOGADO]`

### OB-B8 · "Hay despido sin respaldo de la causal": mirar pagos, no la causal
- **Archivos:** `agente/instrucciones/00-rol-y-limites.md:73`; `09-ausencias-y-termino.md:65-68`, `:82`; `contenido/obra/situaciones/05-despido-sin-comprobante.md:29`, `:47`.
- **Actual (`00:73`):** "Un despido llega sin respaldo de la causal | Administrador de obra, con nota 'riesgo para el mandante, derivar al abogado'"
- **Propuesto:** "Un despido llega sin constancia de pago de cotizaciones, finiquito o aviso con copia a la DT | Administrador de obra, con nota 'riesgo para el mandante, derivar al abogado'". Ajustar `09:65-68` y `:82` y la situación 05 en el mismo sentido: el agente no mira si la causal es justa.
- **Agregar (a `09` y a la situación 05, "autodespido"):** el trabajador puede poner término al contrato por incumplimiento del empleador, con recargo del 50 % (art. 171). `[POR CONFIRMAR CON EL ABOGADO]` si se muestra.
- **Origen:** ficha 01, cambio 1. **Auditoría:** CORREGIDO y NUEVO (falta el art. 171).

### OB-B9 · Plazos de la carta de término
- **Archivo:** `contenido/obra/situaciones/05-despido-sin-comprobante.md:57`.
- **Actual:** "Decirle al contratista como un hecho que 'tiene 3 días': el plazo no está confirmado."
- **Propuesto:** "Decirle al contratista como un hecho que 'tiene 3 días' sin aclarar que son días hábiles desde la separación para las causales del art. 159 n.º 4 y 5 y del art. 160 (6 días hábiles para el n.º 6; 30 días de aviso para el art. 161). Plazo verificado en LeyChile, pendiente de confirmación del abogado."
- **Nota:** no está verificado si el sábado cuenta como día hábil en los plazos del Código.
- **Origen:** ficha 02 (CON6, cambio 4). **Auditoría:** RESISTE (carta a 3 y 6 días hábiles o 30 días de aviso).

### OB-B10 · Finiquito: quién lo ratifica, y en qué casos se exige
- **Archivos:** `agente/instrucciones/09-ausencias-y-termino.md:27`, `:60`, `:140`; `10-cierre.md:20`, `:67-69`.
- **Actual (`09:60`):** "3. **El finiquito firmado y ratificado ante ministro de fe**, cuando esté."
- **Propuesto:** "3. **El finiquito** (o la renuncia o el mutuo acuerdo) ratificado ante el inspector del trabajo, notario, oficial del Registro Civil o secretario municipal, o firmado con el presidente del sindicato o el delegado sindical, o hecho por el trámite electrónico de la Dirección del Trabajo (art. 177). El empleador debe otorgarlo en 10 días hábiles desde la separación. [NO VERIFICADO: si en contratos de hasta 30 días la DT no lo exige.]"
- **`10:20`:** de "Finiquito firmado y **ratificado ante ministro de fe**, si hubo despido o renuncia." a "Finiquito en todo término por vencimiento de plazo, conclusión de obra, despido o renuncia. Si el trabajador sigue empleado por el contratista en otra obra, no se exige finiquito: se exige el certificado F30-1 del período de servicio."
- **Agregar fila de problema (`10`):** "El trabajador no firma el finiquito | No insistir al contratista; avisar al administrador y derivar al abogado."
- **Agregar (art. 177 inc. 7):** una renuncia viciada puede impugnarse; no es un trámite sin riesgo. `[POR CONFIRMAR CON EL ABOGADO]`
- **Origen:** fichas 02 (CON7, cambios 2 y 3) y 01 (cambio 6). **Auditoría:** RESISTE (finiquito en 10 días hábiles; ratificación) y NUEVO (art. 177 inc. 7).

### OB-B11 · Cierre: custodia y borrado
- **Archivo:** `agente/instrucciones/10-cierre.md:54`.
- **Actual:** "No borra nada de una carpeta cerrada."
- **Propuesto:** "No borra nada de una carpeta cerrada antes del plazo de conservación (propuesta: cinco años desde el término de los servicios en la obra). Al vencer avisa al administrador para eliminar o anonimizar, según lo que determine el área de datos personales. Una persona autoriza la supresión."
- **Origen:** fichas 02 (CON8), 01 y 07 (DAT, cambio 4). **Auditoría:** SIN AUDITAR (plazo es propuesta). Ver PL-C6.

### OB-B12 · Control mensual: qué revisa y qué queda por confirmar
- **Archivo:** `agente/instrucciones/08-control-mensual.md:10-11`, `:49-55`.
- **Actual (`:10`):** "Que el F30-1 sea del contratista, de esta obra y del mes que se cierra."
- **Propuesto:** "Que el F30-1 sea del contratista, de esta obra y del último mes cuyas cotizaciones ya vencieron."
- **Actual (`:11-12`):** que los días cotizados calcen con los días trabajados. **Propuesto:** comparar días de asistencia, días de planilla con licencia y otros códigos, y renta imponible de planilla frente a liquidación (SUB3); los días con licencia no se dan por cotizados automáticamente (ver AG-C3).
- **Actual ("Por confirmar", `:49-55`):** cuatro puntos abiertos. **Propuesto:** reemplazarlos por las respuestas de SUB2 y SUB3, que siguen pendientes de confirmación.
- **Origen:** fichas 01 (cambio 3), 04 (SEG4). **Auditoría:** RESISTE (F30-1 y totales) y NUEVO (alcance del art. 22 DFL 44).

### OB-B13 · Control diario: contrato vencido, tolerancia y foto del libro
- **Archivo:** `agente/instrucciones/07-control-diario.md:45`, `:25-28`, `:73-74`.
- **Actual (`:45`):** "Entró con contrato vencido | Igual que el anterior. Trae redactado el anexo de prórroga"
- **Propuesto:** "Entró con contrato vencido | Avisa. Si sigue trabajando después del vencimiento, posible contrato indefinido: consultar al abogado (art. 159 n.º 4). Una prórroga firmada antes del vencimiento es lícita; una segunda renovación lo vuelve indefinido."
- **Actual (`:25`):** "**Tolerancia de horario:** marcar hasta 30 minutos antes de la entrada o hasta 30 minutos después de la salida es normal y no genera aviso"
- **Propuesto:** "**Tolerancia de horario (criterio de obra, sin respaldo legal):** marcar hasta 30 minutos antes de la entrada o después de la salida no genera aviso. No significa que esas horas no se trabajaron ni que no sean extra."
- **Foto del libro (`:73`):** agregar "La foto del libro es una copia de apoyo para el cruce; el registro es el libro del contratista. El agente no calcula horas con ella."
- **Completar "sin contrato escrito"** con SUB6.
- **Origen:** fichas 01 (cambio 5) y 03 (cambios 7 y 8). **Auditoría:** CORREGIDO (la prórroga firmada antes del vencimiento es lícita; vuelve indefinido seguir tras el plazo o la segunda renovación; la tolerancia no tiene respaldo legal).

### OB-B14 · Validación cruzada: permiso, término de obra, contrato marco y por confirmar
- **Archivo:** `agente/instrucciones/04-validacion-cruzada.md`.
- **`:58` (permiso).** Actual: "Se identifica con pasaporte o RUT provisorio y no hay permiso vigente". Propuesto: "No hay un documento que acredite que puede trabajar (residencia o permanencia que habilite, autorización excepcional, o certificado en trámite que habilite según su subcategoría, DS 296 art. 45). El pasaporte no lo acredita; el RUT provisorio tampoco (inferencia, sin norma leída). Todo certificado en trámite pasa a una persona." Multas: Ley 21.325 arts. 103 y 117.
- **`:42-43` ("hasta el término de la obra").** Propuesto: "...es apto si el contrato nombra esta obra, con una nota al administrador: la ley (art. 10 bis) pide que la obra esté determinada en su inicio y en su término; conviene que el contrato diga qué trabajo le pone fin. Si la obra no se nombra, queda observado."
- **`:44-47` (contrato que termina después del marco).** Agregar: "Eso es una regla de acceso de la plataforma. No quiere decir que el contrato de trabajo termine ese día: lo que ocurra con el contrato lo decide el contratista."
- **`:132-135` (por confirmar).** Reemplazar el dato de obra por: "42 horas desde el 26 de abril de 2026 (40 desde el 26 de abril de 2028). Ingreso mínimo: $553.553 desde el 1 de mayo de 2026 ($412.938 para menores de 18 y mayores de 65), con reajuste por decreto a más tardar el 15 de enero de 2027. Proporcional solo en jornadas de 30 horas o menos. Pendiente de confirmar por el abogado." Agregar la prescripción de seis meses de las horas extra (art. 510 inc. 4).
- **Agregar** una nota: hoy un sueldo bajo el mínimo es `no_apto` y una jornada ilegal es `observado` (ver AG-A3).
- **Altura (`:100`):** no cambiar (ver "Lo que la auditoría derribó"). Queda NO VERIFICADO.
- **Origen:** fichas 05 (HAB1, cambios 3 y 6), 02 (CON3, cambios 10 y 11), 03 (cambios 5 y 6). **Auditoría:** CORREGIDO.

### OB-B15 · Documentos de ingreso: derecho a saber, reglamento y firma electrónica
- **Archivo:** `agente/instrucciones/05-documentos-de-ingreso.md:14`, `:58-59`, `:68-73`; `agente/instrucciones/00-rol-y-limites.md` (si hay cita al DS 40).
- **`:14`.** Actual: "**Derecho a saber** (obligación de informar los riesgos)". Propuesto: "**Derecho a saber** (información de los riesgos del puesto, antes de comenzar a trabajar; DS 44 de 2024, art. 15, que reemplazó al DS 40 de 1969 desde 2025-02-01)".
- **`:58-59`.** Actual: "No revisa a la empresa contratista (que su reglamento esté aprobado, impuestos): eso queda fuera." Propuesto: "No revisa a la empresa contratista (impuestos, que su sistema de seguridad funcione): eso queda fuera." Agregar: "No dice que la ley exija la hoja firmada: el art. 15 del DS 44 exige garantizar la información sin pedir firma; el art. 72 pide un registro documental y fidedigno. La hoja firmada es prueba de que el contratista cumplió, y un papel presente no prueba que la entrega ocurrió."
- **`:68-73` ("Por confirmar", firma electrónica de los tres papeles).** Propuesto: "Reglamento interno: la Dirección del Trabajo admitió su entrega en formato electrónico (Ord. 5758/2015 y Ord. 289/2018; textos no leídos completos). Derecho a saber: el Ord. 1028/2015 admite medios electrónicos, pero se dictó bajo el DS 40, hoy derogado. EPP: no hay norma leída; mantener papel o foto de la entrega hasta que el abogado confirme. Las respuestas sobre el legajo están en SEG1 de `contenido/legal/normas/04-seguridad-accidentes-licencias.md`, pendientes de confirmación."
- **Origen:** fichas 04 (cambio 1) y 06 (cambios 6 y 7). **Auditoría:** CORREGIDO. FIR4 "manda papel" se derribó; SEG1 y SEG5 citan el Ord. 289/2018; FIR4 no.

### OB-B16 · Firma electrónica: lo que el agente revisa y lo que nunca dice
- **Archivo:** `agente/instrucciones/06-firma-electronica.md:15-20`, `:39-41`, `:52-62`.
- **`:19-20`.** Actual: "...que el documento haya quedado guardado sin posibilidad de cambiarlo." Propuesto: "...que el documento firmado haya quedado guardado con su huella (hash), la fecha y la hora de firma y la versión del texto de consentimiento aceptado, y que cualquier corrección se haga por anexo."
- **`:39-41`.** Actual: "Firmar en papel es igual de válido y no atrasa su ingreso más de lo que tarde el papel." Propuesto: "Si el trabajador no acepta firmar desde el teléfono, se firma en papel. No se le presiona."
- **Agregar a "Qué revisa":** "Que la autorización diga que el trabajador puede cambiar de idea antes de firmar y que se pida un correo personal, nunca uno de la empresa."
- **`:59-60`.** Actual: "Si el contratista puede operar el teléfono por un trabajador que no tiene celular, o si en ese caso se firma siempre en papel." Propuesto: "Propuesta: firma en papel. El contratista es la contraparte del trabajador: aceptar o firmar por él lo expone a un conflicto de intereses y a un riesgo de falsedad (Código Penal arts. 193 y 197). Que la firma sea un acto personal es una política de la plataforma, no una regla legal (el Código Civil art. 1448 admite la representación). Desde el 15 de octubre de 2027 (Ley 19.628 nueva, art. 12) quien acepta por otro debe estar expresamente premunido de esa facultad; hoy rige el texto anterior."
- **Agregar a "Por confirmar":** cómo la plataforma da a la DT la consulta directa por RUT del empleador (ver PL-C4).
- **Origen:** fichas 06 (cambios 1 a 4) y 07 (cambio 10). **Auditoría:** CORREGIDO (FIR3).

### OB-B17 · Ingreso de trabajador nuevo y con contrato
- **Archivos:** `agente/instrucciones/03-ingreso-trabajador-nuevo.md:7-8`, `:53-56`, `:59-64`; `agente/instrucciones/02-ingreso-trabajador-con-contrato.md:53-57`.
- **`03:7-8`.** Actual: "Si el trabajador no tiene celular, el contratista abre el link por él, con el trabajador presente." Propuesto: "Si el trabajador no tiene celular, el contratista puede ayudarlo con los datos de su solicitud, pero la aceptación de la firma electrónica y la firma las hace el propio trabajador. Si no tiene celular ni correo personal, firma en papel."
- **`03:53-56` (mensaje).** Propuesto: "Don Luis, si Carlos no tiene teléfono, su contrato se firma en papel. Se lo dejo listo para imprimir. Usted no puede aceptar ni firmar por él."
- **`03:59-64` ("Por confirmar", plazo para escriturar).** Propuesto: "15 días desde que el trabajador se incorpora; 5 días si es por obra o servicio determinado o dura menos de 30 días (art. 9 inc. 2); multa de 1 a 5 UTM y presunción a favor del trabajador. La regla de no entrar sin contrato escrito es de la plataforma. Además, el art. 9 bis exige registrar el contrato y su término en el sitio de la DT dentro de 15 días; la plataforma no lo verifica ni lo hace."
- **`02:55`.** Respuesta propuesta: "La ley lo exige cuando el cambio modifica el lugar pactado y excede el art. 12; la plataforma lo pide siempre que el contrato nombra otra obra o no identifica ninguna. Si el contrato dice 'previo anexo', el contrato mismo lo exige. En contratos por obra, un cambio de obra puede requerir contrato nuevo (revisar con abogado)."
- **Origen:** fichas 06 (cambios 5 y 15), 02 (cambios 6 y 12) y 07. **Auditoría:** CORREGIDO (art. 9 bis, nuevo; el 5 días solo para contratos por obra o servicio determinado o menores de 30 días) y CORREGIDO FIR3 (acto personal es política).

### OB-B18 · Contratista no responde: "leído" no es prueba
- **Archivo:** `agente/instrucciones/11-contratista-no-responde.md:11`.
- **Actual:** "Si el mensaje salió y si fue leído."
- **Propuesto:** "Si el mensaje salió y su estado de entrega. 'Leído' solo se anota como dato eventual, no como prueba." Además, el aviso se envía también por correo (SUB5; el correo es el medio formal, el teléfono el operativo).
- **Origen:** fichas 06 (cambio 8) y 01 (cambio 4). **Auditoría:** RESISTE.

### OB-B19 · Licencia médica: qué ve el mandante
- **Archivos:** `contenido/obra/situaciones/03-licencia-medica.md:27`; `contenido/obra/asistencia-ejemplo.md:17`; `contenido/obra/ficha-diaria-ejemplo.md:24`; `agente/instrucciones/09-ausencias-y-termino.md:97-98`.
- **Actual (`situaciones/03:27`):** "5. Informar al mandante solo esto: 'licencia médica, del 14 al 20 de diciembre'."
- **Propuesto:** "5. Informar al mandante solo esto: 'ausencia justificada, del 14 al 20 de diciembre'. Que es licencia médica solo se muestra si el abogado lo confirma (SEG4)."
- **Asistencia y ficha diaria.** Reemplazar "Licencia médica" por "Ausencia justificada" en lo que ve el mandante. Quitar la línea "Revisado por: [firmado] administrativo de obra" (`asistencia-ejemplo.md:19`) como control del libro del contratista.
- **Origen:** fichas 04 (cambio 4) y 03 (cambio 11). **Auditoría:** RESISTE y SIN AUDITAR (SEG4 omite el alcance del art. 22 DFL 44; ver AG-C3).

### OB-B20 · Certificado de antecedentes (depende de rehacer DAT6)
- **Archivos:** `agente/instrucciones/00-rol-y-limites.md:51-53`, `:80-83`; `contenido/obra/situaciones/07-certificado-de-antecedentes.md:21-22`, `:50-56`.
- **Actual (`00:51-53`):** "No lee, no guarda y no decide nada sobre un certificado de antecedentes."
- **Propuesto:** "No decide nada sobre un certificado de antecedentes ni lo usa en ningún veredicto. Si llega uno, no lo abre; si ya lo leyó, no registra su contenido. Avisa al administrador de obra y una persona decide si se elimina el archivo. 'No lo guarda' no se afirma: el archivo puede estar ya en el almacén."
- **Actual (`00:80-83`):** "en general no se puede negar un trabajo por antecedentes salvo casos que la ley define, y pedirlo sin justificación puede ser discriminación."
- **Propuesto:** "Por regla general, el empleador no puede exigir el certificado para contratar; la Dirección del Trabajo solo lo admite cuando es indispensable para la idoneidad del cargo (Ord. 628/2017 y 541/24, no leídos en su texto). La decisión de contratar a quien tiene antecedentes queda en el empleador."
- **Actual (`situaciones/07:21-22`):** "**no leerlo, no guardar su contenido y no usarlo**" **Propuesto:** "no leerlo, retirar el archivo de la plataforma, dejar en la bitácora solo el hecho y no usarlo". El tipo "certificado de antecedentes" no debe existir en el formulario de carga.
- **Origen:** fichas 05 (HAB4, cambios 8 y 9) y 07 (DAT6, cambio 3). **Auditoría:** DEPENDE DE DAT6. DAT6 queda "NO APRUEBA" y contradice a HAB4 (DAT6 dice que los antecedentes no están en el art. 2 g antiguo; HAB4 dice que esa definición es abierta). No aplicar el fundamento legal hasta conciliarlos.

### OB-B21 · Examen: casos 03, 11, 12 (el veredicto no cambia)
- **`examen/casos/03-sueldo-bajo-el-minimo.md:17`.** Actual: "El monto exacto del mínimo lo confirma el abogado." Propuesto: "El mínimo vigente es de $553.553 (Ley 21.830) y el contrato pacta 41 horas semanales, es decir, más de 30: se compara con el mínimo íntegro. Verificada en LeyChile; pendiente de confirmación del abogado." El veredicto `no_apto` se mantiene como criterio de la plataforma (ver AG-A3).
- **`examen/casos/propuestos/11-extranjero-sin-permiso-de-trabajo.md`, "Qué error tiene".** Reemplazar "(visa o permiso de trabajo)" por "(permiso de residencia o permanencia que habilite para trabajar, autorización excepcional o certificado en trámite que habilite)". El veredicto `no_apto` no cambia.
- **`examen/casos/propuestos/12-menor-de-18.md:17`.** Actual: "No cumple la edad mínima para la faena." Propuesto: "Es menor de 18 años y la construcción está prohibida para menores de 18. No tiene arreglo por anexo." El veredicto no cambia.
- **Caso 13 (altura):** no cambiar el veredicto `no_apto`.
- **Si se aplica AG-C1:** agregar fecha de nacimiento y correo inventados a los contratos de ejemplo, o documentar que el examen no mide todo el art. 10.
- **Origen:** fichas 03 (cambio 12), 05 (cambios 10 y 13) y 02 (cambio 13). **Auditoría:** RESISTE y CORREGIDO (HAB1: RUT provisorio como inferencia; HAB2: "Decreto 1 de 2021").

### OB-B22 · Guion de la demo
- **Archivo:** `docs/guion-demo.md:24`.
- **Actual:** "'Práctica contra pago. El agente recomienda retener; decide el administrador.'"
- **Propuesto:** "'Práctica contra pago. El agente propone una retención; decide el administrador, y lo retenido se paga al trabajador.'"
- **Origen:** ficha 08. **Auditoría:** RESISTE.

### OB-B23 · Cláusula nueva: régimen de subcontratación
- **Archivo:** `contenido/obra/contrato-marco.md` (cláusula nueva o declaración en la primera).
- **Propuesto:** declarar que la faena es continua, el rol del Mandante (dueño de la obra o contratista de un tercero), la nómina de subcontratistas y la extensión a ellos de la información que se pide. Con ello se sostiene que rige el régimen de los arts. 183-A a 183-E.
- **Origen:** ficha 01 (cambio 2, SUB1 y SUB4). **Auditoría:** SIN AUDITAR. Matiz: la responsabilidad solidaria pasa a subsidiaria si el mandante hace efectivos información y retención (arts. 183-B, 183-C y 183-D).

## Prioridad C

### OB-C1 · Quiebra del contratista
- **Propuesta:** analizar qué pasa si el contratista quiebra: tras la liquidación solo compensan obligaciones conexas del mismo contrato (Ley 20.720, art. 140); las multas y la garantía resisten si son líquidas. Revisar las cláusulas undécima y quinta con ese criterio.
- **Origen:** ficha 08. **Auditoría:** NUEVO (hallazgo alto).

### OB-C2 · Cesión de facturas
- **Propuesta:** agregar una cláusula que prohíba al Contratista ceder facturas sin reserva expresa de la compensación, o que obligue a aceptar la cesión solo con reserva. Una cesión de facturas aceptada sin reserva extingue la compensación (Código Civil art. 1659; Ley 19.983 no verificada).
- **Origen:** ficha 08. **Auditoría:** NUEVO.

### OB-C3 · Plazo de prescripción de las horas extra y "criterio observado / no apto"
- **Propuesta:** documentar en `04-validacion-cruzada.md` el plazo de seis meses de prescripción de las horas extra (art. 510 inc. 4) y, cuando el abogado decida AG-A3, el criterio unificado de "observado" y "no apto".
- **Origen:** fichas 01, 03 y 02. **Auditoría:** NUEVO.

---

# Pendientes del área legal (no son cambios a otras áreas)

Se anotan aquí para que no se pierdan; los hace el área legal, no un tercero.

1. **`contenido/legal/metodo/criterios-por-especialidad.md:50-53`.** Actual: "La reforma de datos personales tenía vigencia plena fijada para el 1 de diciembre de 2026. Hoy es 19 de diciembre de 2026: **verifica en LeyChile si rige o se postergó [...]**" Propuesto: "La Ley 21.719 tenía vigencia plena fijada para el 1 de diciembre de 2026. La Ley 21.855 (D.O. 23 de noviembre de 2026) la postergó al 15 de octubre de 2027, con las mismas obligaciones. Hasta entonces rige la Ley 19.628 en su texto anterior. Toda ficha que cite artículos de la ley nueva dice "vigencia desde 2027-10-15"." (ficha 05, encabezado; auditoría RESISTE).
2. **Rehacer DAT6 y conciliar HAB4.** DAT6 queda "NO APRUEBA": debe rehacerse en dos columnas (régimen de hoy y vigencia desde 2027-10-15), con los arts. 4, 9, 10, 11, 12 y 13 antiguos de la Ley 19.628, el art. 2 del Código del Trabajo y los Ord. 628/2017 y 541/24 de la DT. Mientras tanto, OB-B20, PL-B7 y AG-B8 usan solo el fundamento de HAB4.
3. **Términos de uso (PLA4).** Sacar a los contratistas y a los trabajadores del alcance de las cláusulas 4 y 14 (no firman el contrato: Código Civil arts. 1545 y 1450); poner un piso al tope de la cláusula 6 (un tope de "lo pagado en 12 meses" vale $0 en piloto, es ilusorio) e incluir indemnidad; ningún aviso exonera de dolo (Código Civil art. 1465; la culpa grave se asimila por el art. 44, doctrina).

## Relacionado

- [[01-subcontratacion]]
- [[02-contrato-y-termino]]
- [[03-jornada-asistencia-sueldo]]
- [[04-seguridad-accidentes-licencias]]
- [[05-habilitacion-extranjeros-menores-altura-antecedentes]]
- [[06-firma-electronica-y-prueba]]
- [[07-datos-personales]]
- [[08-contrato-marco-y-alcance-de-la-plataforma]]
- `contenido/legal/auditorias/2026-12-19-auditoria-de-fichas.md`
- `contenido/legal/metodo/plantilla-ficha.md`
- `contenido/legal/metodo/criterios-por-especialidad.md`
