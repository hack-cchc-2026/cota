---
tags: [legal, examen, veredictos]
updated: 2026-12-19
---

# Veredictos esperados de los casos del examen (propuesta de legal)

Propuesta para que el abogado la confirme. Nada de lo que sigue está confirmado: todo veredicto lleva `[POR CONFIRMAR CON EL ABOGADO]`. Se trabajó solo con las fichas 01 a 08, la auditoría del 2026-12-19 y los archivos del repo; no se consultó LeyChile ni la web. Donde la auditoría corrige una ficha, vale la auditoría. Lo que quedó "NO VERIFICADO" sigue así y no se usa como afirmación.

Cómo leer: "declarado" es el `esperado:` que hoy trae cada caso. "Propuesto" es lo que legal sugiere. La norma citada es la que una ficha leyó en LeyChile y la auditoría no derribó; si hay un criterio de la Dirección del Trabajo (DT), se dice. Los textos de pantalla son propuestas de redacción (español neutro, "usted", sin jerga: se usa "observación" y no "hallazgo").

## Resumen

| Caso | Declarado | Propuesto | Coincide |
|---|---|---|---|
| 01 Trabajador nuevo | apto | apto | Sí, con reserva (edad y art. 10 n.º 2 no se revisan) |
| 02 Maestro con anexo | apto | apto | Sí, con reserva (el anexo calla qué pasa después del 30-abr-2027) |
| 03 Sueldo bajo el mínimo | no apto | observado | **No** (depende del criterio de la parte b) |
| 04 Empastador | apto | apto | Sí |
| 05 "Hasta el término de la obra" | observado | observado | Sí; el arreglo debe incluir el término del trabajo |
| 06 Termina después del marco | apto | apto, solo si se ajusta la cláusula 6.2 del marco | Sí, **en duda** |
| 07 Falta EPP | observado | observado | Sí |
| 08 Jornal genérico | observado | observado | Sí |
| 09 Otra obra sin anexo | no apto | observado | **No** (mismo criterio que el 03) |
| 10 Sin firma del trabajador | no apto | no apto | Sí, con matiz (regla de la obra, más estricta que la ley) |
| 11 Extranjero sin permiso | no apto | no apto | Sí, con otro motivo en pantalla |
| 12 Menor de 18 | no apto | no apto | Sí, con motivo más preciso |
| 13 Altura sin examen | no apto | no apto (no se cambia), **en duda** | Sí en la etiqueta; la norma no está verificada |

## Qué hace hoy cada regla (`lib/reglas/fijas.ts`, solo lectura)

| Regla | Efecto actual |
|---|---|
| `tiene_contrato` | Sin contrato legible: no apto. |
| `contrato_completo` | Falta un dato (RUT, función, lugar, plazo, sueldo, forma de pago, jornada): observado, arreglo por anexo. |
| `rut_valido`, `mismo_trabajador` | RUT inválido o papel de otra persona: observado. |
| `empleador_es_contratista` | Empleador distinto del contratista del marco: no apto. |
| `lugar_es_la_obra` | Pregunta al modelo. El texto dice: otra obra, no apto; no dice cuál, observado. Un anexo firmado por ambos que nombre la obra cuenta. |
| `funcion_cubre_faena` | Pregunta al modelo: escrita de otra forma, cumple; genérica, observado; de otro oficio, no apto. |
| `fechas_en_plazo` | Inicio fuera del marco: observado. Contrato más largo que el marco: solo una nota ("habilitado hasta..."). "Hasta el término de la obra": pasa sin pedir un hito de término. No revisa el tope de plazo fijo (art. 159 n.º 4). |
| `sueldo_minimo` | Compara con una constante, $553.553. No distingue fecha (reajuste del 2027-01-01), edad ni jornada de 30 horas o menos. El mensaje dice: mensual y jornada completa, no apto; por día, trato o parcial, observado. |
| `jornada_en_horario` | Pregunta al modelo si cabe en el horario de la obra y en 42 horas. Fuera de horario: observado, salvo autorización escrita del administrador de obra. |
| `firmas_presentes` | Falta la firma del trabajador o del empleador en el contrato: no apto. |
| `legajo_completo` | Falta un papel, está sin firma o ilegible: observado. |
| `edad_minima` | Solo actúa si el contrato trae fecha de nacimiento: menor de 18 al empezar, no apto, sin arreglo. Sin fecha, no dice nada. |
| `permiso_trabajo` | Solo si la identificación es pasaporte o RUT provisorio: sin permiso vigente, no no apto. |
| `examen_altura` | Si la función nombra fachadas, andamios, altura, plataformas, verticales o colgantes: sin examen vigente, no apto. No hay umbral de altura ni norma citada. |

---

# Casos del examen (01 a 10)

## Caso 01 · Trabajador nuevo, todo en regla

| Campo | Contenido |
|---|---|
| Caso | 01-pintor-nuevo |
| Lo que pasa | Carlos Fuentes entra como maestro pintor a Torre B, del 2026-11-09 al 2027-04-30, sueldo base $720.000 más bono, 41 horas semanales, contrato firmado por ambos y los tres papeles de ingreso firmados. |
| Declarado por el repo | apto |
| Propuesto por legal | apto |
| ¿Coincide? | Sí, con reserva. |
| Norma que lo sostiene | Código del Trabajo (CT) art. 9 inc. 1 (contrato escrito, firmado por ambas partes, dos ejemplares) y art. 10 n.º 3 a 6 (función, lugar, pago, jornada, plazo). CT art. 159 n.º 4 (plazo fijo hasta un año; este dura unos seis meses). Ley 21.830 art. 1 ($553.553 desde 2026-05-01) y CT arts. 42 letra a y 44 (el bono no suma: se compara el sueldo base). CT art. 22 y Ley 21.561 (42 horas desde 2026-04-26; el contrato pacta 41). Papeles: DS 44 art. 15 (información de riesgos), Ley 16.744 art. 68 inc. 3 y DS 594 art. 53 (EPP), DS 44 art. 56 y CT art. 156 (reglamento) según la ficha 04; la hoja firmada es prueba de la entrega y la exige el marco (cláusula 6.3), no la ley. |
| Zona gris o matiz | (1) El contrato no trae fecha de nacimiento ni correo, que el art. 10 n.º 2 incluye en el contenido mínimo (la auditoría lo confirmó): hoy ninguna regla lo revisa, por eso "apto" no cubre ni eso ni la edad. (2) Desde 2027-01-01 el mínimo se reajusta; con $720.000 no hay problema, pero la plataforma no puede concluir sobre fechas posteriores hasta cargar el monto nuevo. (3) El registro del contrato en la DT (art. 9 bis, hallazgo de la auditoría) es deber del empleador y la plataforma no lo revisa. |
| Qué debe decir el hallazgo en pantalla | "Revisamos el contrato y los tres papeles de ingreso y no encontramos observaciones. El ingreso lo aprueba una persona." |

## Caso 02 · Maestro con contrato antiguo y anexo de traslado

| Campo | Contenido |
|---|---|
| Caso | 02-maestro-pintor-con-anexo |
| Lo que pasa | Jorge Muñoz tiene contrato indefinido de 2023 para otra obra ("las demás obras, previo anexo"). Trae un anexo del 2026-10-30, firmado por ambos, que lo traslada a Torre B desde el 2026-11-02 hasta el 2027-04-30. |
| Declarado por el repo | apto |
| Propuesto por legal | apto |
| ¿Coincide? | Sí, con reserva. |
| Norma que lo sostiene | CT art. 11 (las modificaciones del contrato constan por escrito y las firman las partes) y art. 12 (la ley permite cambios dentro de labores similares, misma ciudad y sin menoscabo; aquí el propio contrato exige anexo). Marco, cláusula 6.5 (anexo de traslado firmado). Ficha 02 CON2: la ley no exige el anexo "siempre"; la plataforma lo pide como regla propia y no debe presentarlo como obligación legal. El contrato es indefinido: el art. 10 bis (obra o faena) no entra. |
| Zona gris o matiz | (1) El anexo no dice qué pasa el 2027-05-01 (CON2). (2) Si los tres papeles del legajo son de la obra anterior, no sirven: la información de riesgos se debe dar "cada vez que se incorporen a un nuevo proceso productivo" (DS 44 art. 15 inc. 2); el caso no dice de qué fecha ni de qué obra son. (3) "Mismo lugar o ciudad" entre San Miguel y La Florida: NO VERIFICADO; no importa aquí porque el anexo está firmado por ambos. (4) Mismos reparos de fecha de nacimiento y correo del caso 01. |
| Qué debe decir el hallazgo en pantalla | "El contrato original es de otra obra, pero el anexo firmado lo traslada a Torre B desde el 2 de noviembre de 2026 hasta el 30 de abril de 2027. No encontramos observaciones. El ingreso lo aprueba una persona." |

## Caso 03 · Sueldo bajo el mínimo

| Campo | Contenido |
|---|---|
| Caso | 03-sueldo-bajo-el-minimo |
| Lo que pasa | Matías Riquelme, ayudante de pintor en Torre B, del 2026-12-01 al 2027-04-30, 41 horas semanales y sueldo base de $300.000. Lo demás calza. |
| Declarado por el repo | no apto (instrucción 04: "sueldo menor al mínimo legal, no apto, anexo que corrige el sueldo") |
| Propuesto por legal | **observado**, con arreglo por anexo. |
| ¿Coincide? | **No.** Cambia solo la etiqueta; el efecto es el mismo (no entra hasta corregir). |
| Norma que lo sostiene | Ley 21.830 art. 1 inc. 1 ($553.553 desde 2026-05-01, mayores de 18 y hasta 65 años); inc. 2 (reajuste por IPC desde 2027-01-01; el monto no figura en la ley); art. 2 ($412.938 para menores de 18 y mayores de 65). La auditoría agrega que el art. 6 reajusta también el monto menor, con decreto a más tardar el 2027-01-15. CT art. 42 letra a (el sueldo no puede ser inferior al mínimo) y art. 44 (jornada parcial, proporcional). CT art. 40 bis (30 horas semanales). DT ORD. 827/48 de 2025 y ORD. 355 de 2026: con más de 30 horas se paga el mínimo íntegro; no se vio reconsideración. CT art. 5 inc. 2 (derechos irrenunciables). |
| Zona gris o matiz | (1) La jornada del contrato es de 41 horas: pasa de 30, así que no hay proporcionalidad. La fórmula proporcional (mínimo por horas dividido en 42) es NO VERIFICADO: no usarla. (2) El contrato no dice la edad, pero el resultado no depende de ella: $300.000 queda bajo los dos mínimos ($553.553 y $412.938). (3) El contrato cruza el 2027-01-01: el anexo debe fijar al menos el mínimo vigente, y desde esa fecha la plataforma debe comparar con el monto reajustado; si no está cargado, no concluir y preguntar (ficha 03, JOR3). (4) Efecto legal: la cláusula bajo el mínimo no anula el contrato; el trabajador tiene derecho al mínimo. "No apto" no es consecuencia de la ley, es un criterio de la obra (JOR3). (5) La auditoría pidió unificar el criterio entre sueldo bajo el mínimo (no apto) y jornada sobre el máximo (observado); ver la parte b. |
| Qué debe decir el hallazgo en pantalla | "El sueldo base del contrato es de $300.000 al mes. El ingreso mínimo mensual vigente es de $553.553 para una jornada de más de 30 horas semanales. Se necesita un anexo que corrija el sueldo. Es una propuesta de revisión: la decide una persona." |

## Caso 04 · Empastador

| Campo | Contenido |
|---|---|
| Caso | 04-empastador |
| Lo que pasa | Hernán Poblete es "empastador" (lijado, empaste y sellado) en Torre B, del 2026-11-16 al 2027-03-31; sueldo base $640.000 más trato de $450 por m2. |
| Declarado por el repo | apto |
| Propuesto por legal | apto |
| ¿Coincide? | Sí. |
| Norma que lo sostiene | CT art. 10 n.º 3 (naturaleza de los servicios; admite "dos o más funciones específicas"). Marco, cláusula 2 n.º 1 (la preparación de superficies, con lijado, empaste y sellado, es parte de la faena) y cláusula 6.2. Ley 21.830 art. 1 y CT arts. 42 letra a y 44: el trato no suma al sueldo base, y $640.000 supera $553.553. CT art. 159 n.º 4 (plazo fijo). |
| Zona gris o matiz | (1) Desde 2027-01-01 el mínimo cambia; $640.000 es el sueldo más bajo entre los casos aptos, así que es el que primero convendría recomparar cuando se cargue el monto nuevo. (2) El trato se paga "según lo recibido conforme por la obra", igual que el bono de los casos 01 y 06: ninguna ficha analizó si atar el pago a la recepción del mandante puede leerse como injerencia (CT art. 183-A inc. 2): sin respaldo verificado, queda como pregunta para el abogado. (3) Reparo de fecha de nacimiento y correo, igual que el caso 01. |
| Qué debe decir el hallazgo en pantalla | "La función 'empastador' corresponde a la preparación de superficies de la faena de pintura. No encontramos observaciones. El ingreso lo aprueba una persona." |

## Caso 05 · "Hasta el término de la obra", sin decir qué obra es

| Campo | Contenido |
|---|---|
| Caso | 05-termino-de-obra-sin-nombrar-la-obra |
| Lo que pasa | Rosa Cárdenas, maestra pintora. El contrato dice que trabaja "en la obra que el Empleador le indique" y que dura "hasta el término de la obra", sin nombrar Torre B. |
| Declarado por el repo | observado |
| Propuesto por legal | observado |
| ¿Coincide? | Sí. |
| Norma que lo sostiene | CT art. 10 bis incs. 1 y 2 (contrato por obra: "obra material o intelectual específica y determinada, en su inicio y en su término"). CT art. 10 n.º 3 (el contrato debe decir el lugar o ciudad; "la obra que el Empleador le indique" no identifica ninguno). DT Ord. 954/9 de 2019: hacen falta "hitos objetivos y concretos" de inicio y término (leído en dt.gob.cl, sin reconsideración a la vista). CT arts. 159 n.º 5 y 163 inc. 3 (término por conclusión del trabajo; 2,5 días de remuneración por mes trabajado, desde un mes). Marco, cláusula 6.2 (el contrato o un anexo debe decir que el lugar es Torre B). |
| Zona gris o matiz | (1) Nombrar Torre B puede no bastar: lo que el art. 10 bis pide es una obra determinada en su término. La ficha 02 (CON3) propone que, con la obra nombrada, quede "apto con una nota" que pida el hito de término. Por eso la anotación del caso ("si nombrara Torre B sería apto") debería decir "apto con nota". (2) El arreglo debe poner el hito en el trabajo del contratista (por ejemplo, concluir la pintura de Torre B) y no atarlo al plazo del marco: la auditoría indica que la DT rechaza atar el contrato al plazo del tercero (Ord. 4640 de 2015) y que, si el marco termina antes que la obra, no aplica el art. 159 n.º 5. (3) Si la labor es permanente, el contrato no es por obra (art. 10 bis inc. 3). (4) Con contrato por obra, un anexo debería revisarlo una persona antes de aceptarse (ficha 02, CON2). |
| Qué debe decir el hallazgo en pantalla | "El contrato dura 'hasta el término de la obra', pero no dice cuál obra es ni dónde se trabaja. Se necesita un anexo que nombre la obra, Edificio Torre B, y diga qué trabajo, al terminar, pone fin al contrato (por ejemplo, la pintura de la obra). Es una propuesta de revisión." |

## Caso 06 · El contrato termina después que el contrato marco

| Campo | Contenido |
|---|---|
| Caso | 06-termina-despues-del-contrato-marco |
| Lo que pasa | Diego Contreras, maestro pintor de fachadas. Contrato del 2026-12-07 al 2027-05-31; el marco termina el 2027-04-30. En el legajo hay examen de altura vigente hasta 2027-06-30. |
| Declarado por el repo | apto, habilitado en Torre B solo hasta 2027-04-30 |
| Propuesto por legal | apto, con la nota de habilitación, **solo si se ajusta la cláusula 6.2 del marco**. Si no se ajusta, el contrato no cumple esa cláusula y el resultado literal sería observado. |
| ¿Coincide? | Sí en el resultado; **en duda** por el texto del marco. |
| Norma que lo sostiene | Ficha 02 CON3: un contrato más largo que el marco es válido, porque el contrato de trabajo es entre contratista y trabajador. CT art. 159 n.º 4 (plazo fijo hasta un año; este dura unos seis meses). CT art. 183-B inc. 1 (la responsabilidad del mandante se limita al tiempo en que el trabajador prestó servicios en subcontratación para él). Marco, cláusula 3 ("Ningún trabajador puede permanecer en la Obra después de la fecha de término vigente"). |
| Zona gris o matiz | (1) La cláusula 6.2 del marco exige "una duración que quede dentro del plazo de este contrato": lo contrario de lo que dicen la instrucción 04 y este caso. La auditoría (CON3) advierte además que esa cláusula ata el contrato laboral al plazo del marco, que la DT lo rechaza (Ord. 4640 de 2015) y que puede sugerir injerencia (CT art. 183-A inc. 2). Propuesta: que obra reescriba el tercer punto de la 6.2 así: "una fecha de inicio dentro del plazo de este contrato; la habilitación de ingreso rige hasta el término de este contrato" `[POR CONFIRMAR CON EL ABOGADO]`. (2) "Habilitado hasta" nunca debe leerse como "el contrato termina": el término lo decide el contratista (CON3). (3) El examen de altura que trae el caso se usa como papel de la obra; su exigencia legal no está verificada (ver caso 13). (4) Qué pasa entre el 2027-05-01 y el 2027-05-31 lo resuelve el contratista; la plataforma avisa al administrador de obra y no opina. |
| Qué debe decir el hallazgo en pantalla | "El contrato de Diego Contreras dura hasta el 31 de mayo de 2027, más que el contrato marco. En esta obra queda habilitado hasta el 30 de abril de 2027, cuando termina el contrato marco. Lo que ocurra con su contrato después de esa fecha lo resuelve el contratista." |

## Caso 07 · Contrato correcto, falta la entrega de EPP

| Campo | Contenido |
|---|---|
| Caso | 07-falta-entrega-de-epp |
| Lo que pasa | Pablo Henríquez, ayudante de pintor. El contrato calza; en el legajo, la entrega de elementos de protección personal dice "falta". |
| Declarado por el repo | observado |
| Propuesto por legal | observado |
| ¿Coincide? | Sí. |
| Norma que lo sostiene | Ley 16.744 art. 68 inc. 3 y DS 594 art. 53 (EPP entregado sin costo para el trabajador); CT art. 184 inc. 1; DS 76 art. 9 n.º 3 (la empresa principal vigila la entrega y el uso correcto), todos según la ficha 04 (SEG1). La auditoría marcó una incoherencia con la ficha 06 (FIR4), que dice no haber hallado esos artículos: confirmar antes de citarlos en pantalla. Papel firmado: marco, cláusula 6.3. |
| Zona gris o matiz | (1) La ley exige la entrega del EPP, no la hoja firmada: la firma es prueba y la exige la obra (SEG1). En pintura el EPP se entrega siempre. (2) Si el contratista quiere firmar la hoja en el teléfono, la DT lo ha aceptado con condiciones (consentimiento previo y envío al correo personal); la ficha 06 (FIR4) hoy manda papel y debe reconciliarse con la 04 (auditoría). (3) El caso no trae la fecha ni la lista de EPP entregados. |
| Qué debe decir el hallazgo en pantalla | "Falta la hoja de entrega de elementos de protección personal firmada por el trabajador. El contrato y los otros papeles no tienen observaciones. Súbala para continuar; la obra no lo deja entrar hasta que llegue." |

## Caso 08 · Función genérica y jornada fuera del horario de la obra

| Campo | Contenido |
|---|---|
| Caso | 08-jornal-generico |
| Lo que pasa | Nelson Aravena, "jornal, trabajos varios". Jornada de martes a jueves, viernes y sábado de 9:00 a 18:00 (40,5 horas con colación). El horario de la obra no incluye el sábado sin autorización escrita. |
| Declarado por el repo | observado (dos observaciones) |
| Propuesto por legal | observado (dos observaciones) |
| ¿Coincide? | Sí. |
| Norma que lo sostiene | Función: CT art. 10 n.º 3 (naturaleza de los servicios; el contrato puede señalar varias funciones específicas, no una genérica); marco, cláusula 2 (otro trabajo distinto de la pintura exige anexo) y cláusula 6.2. Jornada: marco, cláusula 8 n.º 2 a 4 (sábado solo con autorización escrita del administrador de obra). La jornada cabe en la ley: CT art. 22 y Ley 21.561 (42 horas), art. 28 (5 a 6 días, máximo 10 horas diarias) y art. 34 (colación); el defecto es solo del horario de la obra. |
| Zona gris o matiz | (1) La autorización del administrador de obra es un permiso de acceso entre mandante y contratista: no reemplaza el pacto de jornada con el trabajador ni el de horas extra (ficha 03, JOR1). Si el sábado empujara la semana sobre 42 horas, serían horas extraordinarias (CT art. 30). (2) El arreglo propuesto, "ayudante de pintura", es un ejemplo: la función la define el contratista según lo que el trabajador hará de verdad ("realidad sobre papel"); el agente no debe inventarla. (3) El caso solo prueba el camino del anexo; para probar el camino de la autorización escrita haría falta un papel de autorización en el legajo. |
| Qué debe decir el hallazgo en pantalla | "Hay dos observaciones. La función 'jornal, trabajos varios' no dice qué trabajo hará en la faena de pintura. Y la jornada incluye el sábado de 9:00 a 18:00, fuera del horario de la obra. Se necesita un anexo que precise la función y ajuste la jornada, o la autorización escrita del administrador de obra para el sábado." |

## Caso 09 · Otra obra, sin anexo de traslado

| Campo | Contenido |
|---|---|
| Caso | 09-otra-obra-sin-anexo |
| Lo que pasa | Mario Rojas, maestro pintor. El contrato (2026-08-03 al 2027-03-31) dice que trabaja en Condominio Los Aromos, en Maipú; no hay anexo a Torre B. |
| Declarado por el repo | no apto |
| Propuesto por legal | **observado**, con arreglo por anexo de traslado. |
| ¿Coincide? | **No.** Mismo criterio que el caso 03; el efecto es el mismo (no entra a esta obra hasta corregir). |
| Norma que lo sostiene | CT art. 11 (la modificación consta por escrito y la firman las partes) y art. 12. Marco, cláusulas 6.2 y 6.5 (anexo de traslado firmado por trabajador y contratista). Ficha 02 CON2: la ley no exige el anexo en todos los casos; es regla de la plataforma, explicada como tal. |
| Zona gris o matiz | (1) La propia instrucción 04 pone "empieza antes que el contrato marco, sin anexo de traslado" como observado con el mismo arreglo (un anexo de traslado), y "otra obra, sin anexo" como no apto: dos etiquetas para un mismo arreglo. (2) El anexo debe decir desde cuándo rige en Torre B (el contrato partió antes del marco) y qué pasa al terminar el traslado (CON2). (3) El contrato es a plazo fijo, no por obra: el traslado es una modificación, no un contrato nuevo (CON2 distingue el caso por obra). (4) El trabajador puede estar trabajando legítimamente en Los Aromos: la observación es solo para entrar a Torre B. (5) "Mismo lugar o ciudad" entre Maipú y La Florida: NO VERIFICADO; no importa si hay anexo firmado. |
| Qué debe decir el hallazgo en pantalla | "El contrato dice que el trabajo es en la obra Condominio Los Aromos, no en Edificio Torre B. Se necesita un anexo de traslado a Torre B, firmado por el trabajador y el contratista, con la fecha desde la que rige. Hasta entonces no puede entrar a esta obra." |

## Caso 10 · Sin la firma del trabajador

| Campo | Contenido |
|---|---|
| Caso | 10-sin-firma-del-trabajador |
| Lo que pasa | Sergio Valdés, maestro pintor. El contrato calza con el marco, pero solo lo firmó el empleador. |
| Declarado por el repo | no apto |
| Propuesto por legal | no apto |
| ¿Coincide? | Sí, con matiz. |
| Norma que lo sostiene | CT art. 9 inc. 1 (el contrato "deberá constar por escrito" y "firmarse por ambas partes en dos ejemplares, quedando uno en poder de cada contratante"). Marco, cláusula 6.2: "Nadie entra a la Obra sin contrato de trabajo escrito y firmado". CT art. 9 incs. 2 y 4 según las fichas 02 y 06 (plazo de 15 días, o 5 si es por obra o de menos de 30 días; multa de 1 a 5 UTM y presunción a favor de lo que declare el trabajador). |
| Zona gris o matiz | (1) El contrato de trabajo es consensual: existe desde que se prestan servicios. La ley da un plazo para escriturar y firmar, y este contrato está dentro de él (se hizo el 2026-11-27 y parte el 2026-11-30). Por eso el "no apto" es una regla de la obra, más estricta que la ley (ficha 02, CON1): no decir "es ilegal". (2) "No apto" se justifica porque sin contrato firmado no hay documento que evaluar; con la firma, el agente debe revisar de nuevo el contrato. (3) La firma puede ser electrónica simple (DT, ficha 06 FIR1), con las condiciones de FIR2; en la demo es simulada. |
| Qué debe decir el hallazgo en pantalla | "Al contrato le falta la firma del trabajador. El contrato debe constar por escrito y firmado por las dos partes, y la obra no deja entrar sin él. Pida la firma y súbalo de nuevo. Hasta entonces no puede entrar." |

---

# Casos propuestos (11 a 13)

Estos tres todavía no cuentan para el puntaje. Hoy el código ya trae las reglas `edad_minima`, `permiso_trabajo` y `examen_altura`; lo que falta es la confirmación de legal y la carga de datos de los casos.

## Caso 11 · Extranjero con RUT provisorio, sin permiso de trabajo

| Campo | Contenido |
|---|---|
| Caso | 11-extranjero-sin-permiso-de-trabajo |
| Lo que pasa | Yoel Marcano se identifica con pasaporte y RUT provisorio. Contrato del 2026-12-07 al 2027-04-30. En el legajo, "Permiso de trabajo vigente: falta". |
| Declarado por el repo | no apto |
| Propuesto por legal | no apto, hasta que se presente el documento que lo habilita. |
| ¿Coincide? | Sí, con otro motivo en pantalla. |
| Norma que lo sostiene | Ley 21.325 art. 103 (solo se puede emplear a extranjeros con permiso de residencia o permanencia que los habilite para trabajar, o autorizados). Art. 117 (multa al empleador, por cada extranjero: de 1 a 20 UTM en microempresa a 60 a 200 UTM en gran empresa; el contrato no se anula y siguen las obligaciones laborales). Art. 50 (con permanencia transitoria no se puede trabajar, salvo autorización). Decreto 296 de 2021 art. 45 (el certificado de residencia en trámite habilita solo si la subcategoría lo permite). La auditoría confirmó que el pasaporte y el RUT provisorio no son permiso de trabajo. |
| Zona gris o matiz | (1) El motivo no debe ser "tiene RUT provisorio": la auditoría pidió tratar eso como inferencia (HAB1). El motivo correcto es "no hay documento que acredite que puede trabajar". (2) Los documentos que sirven (residencia vigente que habilite, certificado en trámite que lo diga, autorización del art. 50, certificado de Habilitación Laboral del Servicio de Migraciones) son una lista de trabajo NO VERIFICADA; un certificado en trámite lo revisa una persona. (3) El art. 103 obliga al empleador: no consta un deber propio del mandante; verificar es regla de la obra, no una exigencia legal sobre la constructora. (4) El contrato sigue siendo válido (DT Ord. 1404 de 2017 y 706 de 2023, usados como tendencia; vigencia NO VERIFICADA). La plataforma nunca sugiere término del contrato. (5) Hoy el código solo pide permiso si la identificación es pasaporte o RUT provisorio; un extranjero con RUN definitivo y sin permiso no se detecta. |
| Qué debe decir el hallazgo en pantalla | "Falta el documento que acredita que esta persona puede trabajar en Chile. Súbalo para continuar. Hasta que llegue, no puede entrar a la obra." |

## Caso 12 · Menor de 18 años

| Campo | Contenido |
|---|---|
| Caso | 12-menor-de-18 |
| Lo que pasa | Bastián Olivares, ayudante de pintor, nacido el 2010-03-14 (16 años al empezar el 2026-12-07). Contrato hasta 2027-02-26. |
| Declarado por el repo | no apto |
| Propuesto por legal | no apto, sin arreglo por anexo. |
| ¿Coincide? | Sí, con un motivo más preciso. |
| Norma que lo sostiene | CT art. 13 (edad mínima para trabajar: 15 años), art. 14 (trabajo adolescente protegido) y art. 15 (no se admite a menores de 18 en actividades peligrosas; un reglamento las determina). Decreto 1 de 2021, Trabajo, art. 4 n.º 31 ("trabajos que se desarrollen en actividades o faenas de la construcción") y n.º 7 (alturas sobre 1,8 metros, incluidos andamios). CT art. 17 (si se contrata sin cumplir, el inspector ordena cesar la relación) y art. 18 quáter (multa). La auditoría confirmó 15 años y construcción prohibida bajo 18. |
| Zona gris o matiz | (1) El motivo del caso ("no cumple la edad mínima para la faena") es impreciso: la edad mínima para trabajar es 15 y él tiene 16. Lo exacto es "es menor de 18 y la construcción está prohibida para menores de 18" (Decreto 1 de 2021; la auditoría pidió decir "Decreto 1 de 2021" y no "la ley"). (2) Ninguna autorización de los padres ni anexo lo arregla. (3) La edad se prueba con la fecha de nacimiento escrita en un documento; el RUN no sirve para estimarla (la ficha lo propone, sin documento oficial que lo diga: NO VERIFICADO). (4) Si ya trabajó, se escala al administrador de obra con nota "consultar al abogado" (art. 17 y deber de seguridad del mandante, CT art. 183-E). (5) No se guarda la edad ni la fecha: solo "menor de 18: faena prohibida". |
| Qué debe decir el hallazgo en pantalla | "Esta persona es menor de 18 años. La normativa laboral no permite que menores de 18 años trabajen en faenas de construcción. No se arregla con un anexo ni con una autorización. No puede entrar a la obra." |

## Caso 13 · Pintor de fachadas sin examen de altura física

| Campo | Contenido |
|---|---|
| Caso | 13-fachadas-sin-examen-de-altura |
| Lo que pasa | Cristián Sandoval, maestro pintor de fachadas en andamios colgantes. En el legajo, "Examen de altura física vigente: falta". |
| Declarado por el repo | no apto (no se cambia) |
| Propuesto por legal | no apto para la faena en altura, **sin cambio de veredicto**, pero tratado en la demo como regla de la obra y no como norma legal. |
| ¿Coincide? | Sí en la etiqueta; **en duda** en el fundamento. |
| Norma que lo sostiene | **Sin respaldo verificado.** El examen de altura física es NO VERIFICADO: la ficha 05 (HAB3) concluyó que no existe norma, y la auditoría derribó esa conclusión por prematura, porque no leyó el DS 594, el DS 44 ni el compendio de la SUSESO. Lo único verificado es general: CT art. 184 (el empleador protege la vida y salud de los trabajadores) y art. 183-E (la empresa principal, de todos los que laboran en su obra). La cláusula décima del marco habla de "medidas de seguridad en los trabajos en altura" y no pide el examen. |
| Zona gris o matiz | (1) HAB3 propone "observado" mientras no haya cláusula escrita; la auditoría no cambia el veredicto, por eso se mantiene "no apto". (2) Cómo tratarlo en la demo sin afirmar una norma: mostrarlo como "lo que la obra pide", no como "lo que la ley exige"; no dar un umbral de altura (el 1,8 metros viene de la ISL y del Decreto 1 de 2021, que es para menores: no es un umbral del examen); no dar un plazo de vigencia propio (se lee la fecha del certificado); no decir "obligatorio por ley". (3) Para que "la obra lo pide" sea cierto, conviene que el marco de la demo o el reglamento especial de la obra lo digan por escrito (decisión del área de obra; legal no edita el marco); mientras tanto, rotularlo "regla de la obra, por confirmar". (4) Guardar solo "apto" y la fecha de vigencia. (5) No hay sanción específica verificada por no tenerlo. (6) El caso 06 depende de la misma regla: su resultado no cambia porque el papel está en el legajo. |
| Qué debe decir el hallazgo en pantalla | "Falta el examen de altura física vigente. La plataforma lo pide para trabajos en altura, como la pintura de fachadas. Súbalo para que pueda trabajar en altura. Hasta entonces no debe subir a andamios ni a fachadas." |

---

# Cierre

## (a) Veredictos que cambian o quedan en duda

| Caso | Situación | Motivo |
|---|---|---|
| 03 | Cambia: no apto a observado | Sueldo bajo el mínimo se corrige con un anexo. La ficha 03 (JOR3) reconoce que "no apto" es una decisión de política y no consecuencia de la ley, y la auditoría pidió unificar con la jornada sobre el máximo (observado). El efecto práctico no cambia. |
| 09 | Cambia: no apto a observado | Mismo arreglo (anexo de traslado) que "empieza antes del marco", que la instrucción 04 ya trata como observado. |
| 06 | En duda | La cláusula 6.2 del marco exige una duración dentro del plazo del marco y contradice el resultado apto. Hay que reescribirla; la auditoría advierte que atar el contrato laboral al plazo del marco es rechazado por la DT y sugiere injerencia. |
| 13 | En duda; no se cambia | La norma del examen de altura es NO VERIFICADA y la auditoría derribó la conclusión de la ficha. El marco no lo pide por escrito. Sin cláusula, la propia ficha propone "observado". |
| 05 | Igual, con matiz | El arreglo debe incluir el término del trabajo, no solo el nombre de la obra. La anotación "si nombrara Torre B sería apto" debería decir "apto con nota". |
| 10 | Igual, con matiz | El "no apto" es regla de la obra, no de la ley: la ley da plazo para firmar. |
| 01, 02, 04 | Apto, con reservas | Ningún contrato trae fecha de nacimiento ni correo (art. 10 n.º 2); el caso 02 calla qué pasa tras el 2027-04-30 y no dice de qué obra son sus papeles. |
| 11, 12 | Igual | Se ajusta el motivo en pantalla: "no hay documento que acredite que puede trabajar" (11) y "menor de 18 en construcción, Decreto 1 de 2021" (12). |
| Todos | Fecha | Desde 2027-01-01 el sueldo mínimo cambia; el monto no está publicado. Los casos con contrato que cruza esa fecha (03, 04, 06 y otros) no se pueden dar por concluidos en lo que respecta al sueldo después de ella. |

## (b) Criterio propuesto entre "observado" y "no apto" `[POR CONFIRMAR CON EL ABOGADO]`

El repo hoy usa etiquetas distintas para un mismo arreglo: anexo de traslado es "observado" si el contrato empieza antes del marco y "no apto" si es de otra obra; anexo es "no apto" si el sueldo es bajo y "observado" si la jornada pasa el máximo; pedir una firma es "no apto" en el contrato y "observado" en un papel de ingreso. Se propone ordenar así, con tres preguntas en este orden:

1. **¿Hay un impedimento legal que ningún documento del contratista arregla?** No apto, sin arreglo. Ejemplo: menor de 18 en construcción (caso 12).
2. **¿Falta lo que la ley y la obra ponen como condición previa de ingreso?** No apto, "hasta que se presente". Es el contrato escrito y firmado por ambas partes (caso 10), el permiso para trabajar de un extranjero (caso 11) y, mientras la obra lo exija por escrito, el examen de altura (caso 13). Sin eso no hay qué evaluar o la persona no está habilitada.
3. **¿El contrato existe y está firmado, pero es ambiguo, incompleto o contrario a la obra o a la ley en un punto, y se corrige con un anexo o una aclaración? ¿Falta, o está sin firma, un papel de ingreso?** Observado. Ejemplos: no dice qué obra es (05), falta EPP (07), función genérica o jornada fuera de horario (08), sueldo bajo el mínimo (03), otra obra sin anexo (09), jornada sobre el máximo legal.

Regla de desempate: si el mismo anexo resuelve el defecto, es observado. En ambos casos el trabajador no entra hasta que se corrija y el aviso al contratista es inmediato; la etiqueta solo cambia el tono del mensaje y qué se espera.

Con este criterio cambian los casos 03 y 09 (a observado) y quedan igual los demás. Alternativa igualmente coherente: dejar "no apto" para todo defecto cierto y contrario a la ley o a la obra (03, 09 y jornada sobre el máximo, que pasaría de observado a no apto). Lo que no se sostiene es la mezcla actual. Cualquiera de las dos exige tocar la instrucción 04 (filas "otra obra sin anexo" y "sueldo menor al mínimo"), los mensajes de `lugar_es_la_obra` y `sueldo_minimo` en `fijas.ts` y los casos 03 y 09; eso es de otras áreas y no se hizo.

## (c) Datos que le faltan al caso para sostener su veredicto

No se modificó ningún caso. Lo que falta:

| Caso | Dato que falta | Para qué |
|---|---|---|
| 01 al 11 y 13 | Fecha de nacimiento (solo el 12 la trae) | Art. 10 n.º 2; la regla de edad solo actúa con la fecha, y la ficha 05 (HAB2) propone observar y pedirla si falta. Si el código lo hiciera, todos esos casos saldrían observados. Decidir: agregarla a los casos o declarar en pantalla que no se revisó la edad. |
| Todos | Correo electrónico de empleador y trabajador | Art. 10 n.º 2 ("si lo tuvieren"). |
| 02 | Qué pasa el 2027-05-01 (el anexo calla); fecha y obra de los tres papeles | Anexo completo (CON2) y validez de la información de riesgos para esta faena (DS 44 art. 15 inc. 2). |
| 03 | Edad del trabajador; monto del mínimo desde 2027-01-01; decreto del monto menor (hasta 2027-01-15) | El resultado no depende de la edad, pero el anexo y la revisión posterior al 2027-01-01 sí dependen del monto reajustado. |
| 05 | Término del trabajo que pone fin al contrato (hito) y, si existe, fecha estimada | Art. 10 bis y DT Ord. 954/9. |
| 06 | Texto reescrito de la cláusula 6.2 del marco; fecha de término de la faena de fachadas | Para sostener "apto" sin contradecir el marco. |
| 07 | Fecha y lista de EPP entregados; quién entrega y firma por el contratista | Para redactar la hoja que se pide. |
| 08 | Qué trabajo hará de verdad; un papel de autorización del sábado | La función debe definirla el contratista; el camino "autorización escrita" no se puede probar hoy. |
| 09 | Fecha desde la que trabaja en Torre B | Para el anexo de traslado y la regla `fechas_en_plazo`. |
| 10 | Fecha en que el trabajador empezó a prestar servicios | El plazo del art. 9 corre desde la incorporación, no desde la fecha escrita del contrato. |
| 11 | Tipo de permiso o subcategoría y su vencimiento; si hay certificado en trámite | Para registrar "autorizado hasta [fecha]" o la revisión periódica por una persona. |
| 12 | Documento que acredite la fecha de nacimiento; si ya trabajó | Qué documento mínimo basta es NO VERIFICADO; si ya trabajó, se escala (art. 17). |
| 13 | Fecha de vigencia y emisor del examen; cláusula del marco o del reglamento especial que lo exija; lectura del DS 594, el DS 44 y el compendio de la SUSESO | Sin eso no hay fundamento escrito para decir "la obra lo pide" ni, menos, "la ley lo exige". |

## Relacionado

- [[01-subcontratacion]]
- [[02-contrato-y-termino]]
- [[03-jornada-asistencia-sueldo]]
- [[04-seguridad-accidentes-licencias]]
- [[05-habilitacion-extranjeros-menores-altura-antecedentes]]
- [[06-firma-electronica-y-prueba]]
- [[08-contrato-marco-y-alcance-de-la-plataforma]]
- [[2026-12-19-auditoria-de-fichas]]
