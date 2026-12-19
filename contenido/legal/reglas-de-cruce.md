---
tags: [legal, reglas, validacion-cruzada, propuesta]
updated: 2026-12-19
---

# Reglas de cruce: qué compara cada una y cuándo es "observado" o "no apto" (propuesta)

**Estado:** PROPUESTA. Nada está confirmado. Todo `[POR CONFIRMAR CON EL ABOGADO]`.
**Fuentes:** las fichas 01 a 08 de `contenido/legal/normas/` y la auditoría del 2026-12-19 (manda sobre las fichas). No se consultó LeyChile ni la web: lo "NO VERIFICADO" sigue así.
**Alcance:** las 12 reglas fijas de `lib/reglas/fijas.ts` que pidió el encargo, las tres reglas de habilitación que el código ya trae (`edad_minima`, `permiso_trabajo`, `examen_altura`) y lo que dicen las instrucciones 04 y 05. Cada veredicto es una propuesta del agente que revisa una persona.

## Criterio propuesto para "observado" y "no apto"

La auditoría encontró el criterio inconsistente: una jornada sobre el máximo legal queda "observada" y un sueldo bajo el mínimo queda "no apto", y los dos se corrigen con un anexo. Se propone una sola regla de dos preguntas:

1. **¿La ley, o una cláusula escrita del contrato marco, impide hoy que esta persona trabaje en esta faena, o el papel muestra que el empleador o la persona no es la que corresponde?** Si sí, **no apto**. No se arregla con un papel del contratista (menor de 18 años, extranjero sin documento que lo habilite, empleador distinto del contratista, función de otro oficio).
2. **Si no, ¿el defecto se corrige con un papel que el contratista puede entregar o firmar** (contrato, firma, anexo, constancia, certificado)? Si sí, **observado**, con el arreglo ya redactado.

En ambos casos el trabajador no entra mientras no se corrija (instrucciones 04 y 05). La diferencia está en lo que se le dice al contratista: "observado" es "falta o hay que corregir esto"; "no apto" es "hay un impedimento que no depende de un anexo".

Con este criterio **cambian de "no apto" a "observado"** respecto de hoy: contrato ausente (`tiene_contrato`), firma faltante (`firmas_presentes`), sueldo bajo el mínimo (`sueldo_minimo`), otra obra sin anexo (`lugar_es_la_obra`) y examen de altura sin cláusula escrita (`examen_altura`). La alternativa es mantener "no apto" en esos casos como **criterio de obra** y rotularlo así, no como consecuencia de la ley: la ley no declara nula ninguna de esas situaciones. Es el primer punto que necesita decisión del abogado.

Una duda aparte: la instrucción 01 dice que una firma faltante deja el contrato "observado" y la 04 dice "no apto". Hay que unificar.

## Resumen

| Regla | Observado cuando | No apto cuando |
|---|---|---|
| `tiene_contrato` | No hay contrato escrito legible en el legajo | Nunca por sí sola (hoy: no apto) |
| `contrato_completo` | Falta o no se lee un dato del art. 10 del CT | Nunca |
| `rut_valido` | El dígito verificador no calza | Nunca |
| `mismo_trabajador` | Un papel trae otro RUT | Nunca |
| `empleador_es_contratista` | Falta el RUT del empleador o del contratista: pregunta | El RUT del empleador no es el del contratista |
| `lugar_es_la_obra` | No dice qué obra es, o nombra otra y falta el anexo (hoy: no apto) | Nunca por sí sola |
| `funcion_cubre_faena` | Función genérica ("jornal", "trabajos varios") | Función de otro oficio |
| `fechas_en_plazo` | Parte antes del marco sin anexo; no dice cuánto dura; "hasta el término de la obra" sin decir qué obra | Nunca. Termina después del marco: apto con nota |
| `sueldo_minimo` | Sueldo base bajo el mínimo (hoy: no apto), sin forma de pago, o pago por día, a trato o jornada parcial | Nunca por sí sola (criterio de obra alternativo: no apto) |
| `jornada_en_horario` | Pasa del máximo legal, o parte queda fuera del horario de la obra sin autorización escrita | Nunca |
| `firmas_presentes` | Falta la firma del trabajador o del empleador en el contrato o en un anexo (hoy: no apto) | Nunca por sí sola |
| `legajo_completo` | Falta un papel, está sin firma del trabajador, ilegible, de otra persona, de otra faena o con fecha posterior al inicio | Nunca por sí sola |
| `edad_minima` | No se puede determinar la edad por falta de fecha de nacimiento | Es menor de 18 años |
| `permiso_trabajo` | Certificado en trámite: lo revisa una persona | Extranjero sin documento que lo habilite, o con el documento vencido |
| `examen_altura` | Faena en altura sin examen o sin vigencia (con restricción de no subir) | Solo si el contrato marco o el reglamento de la obra lo exigen por escrito |

---

## 1. `tiene_contrato`

- **Qué compara:** que el legajo traiga un contrato de trabajo escrito, legible, del trabajador.
- **Base legal verificada:** CT art. 9 incs. 1, 2 y 4 (el contrato consta por escrito y firmado en 15 días corridos desde la incorporación, o 5 si es por obra o faena o dura menos de 30 días; multa de 1 a 5 UTM; sin escrito se presume lo que declare el trabajador). CT art. 8 (la prestación de servicios hace presumir contrato). Código Civil art. 50 (los plazos de días son corridos).
- **Observado o no apto (propuesta):** observado. El arreglo es entregar el contrato. Si el trabajador ya está en la obra y pasó el plazo de 15 o 5 días corridos, además se alerta al administrador de obra por los días que lleva. La ley no impide empezar a trabajar antes de firmar: que no entre sin contrato es regla de la plataforma, más estricta que la ley.
- **Qué cambia la auditoría:** el mensaje "No hay un contrato de trabajo legible" debe decir **contrato escrito**: un contrato existe aunque no esté escrito, y el texto actual podría usarse para negar la relación. El mensaje distingue lo que exige la ley (15 o 5 días corridos desde que empieza) de lo que exige la plataforma (antes de entrar). El plazo se cuenta desde la incorporación efectiva, no desde la fecha escrita del contrato.
- **Prueba sugerida:** entrada: legajo con la cédula, el derecho a saber y el EPP, sin ningún contrato. Salida esperada: observado, con el hallazgo "Falta el contrato de trabajo escrito", arreglo "Pedir al contratista el contrato de trabajo" y sin otras reglas evaluadas. Segundo caso: el mismo legajo, y el trabajador figura en la obra desde hace 20 días: observado y además aviso al administrador por 20 días corridos.

## 2. `contrato_completo`

- **Qué compara:** que el contrato traiga los datos mínimos y que se lean: RUT del trabajador, lugar, fecha de inicio, plazo, función, remuneración, forma de pago y jornada.
- **Base legal verificada:** CT art. 10 (partes con nacionalidad, domicilio y correo si lo tienen, fechas de nacimiento e ingreso; naturaleza de los servicios y lugar o ciudad; monto, forma y período de pago; duración y distribución de la jornada; plazo) y art. 11 (modificaciones por escrito, firmadas).
- **Observado o no apto (propuesta):** observado siempre. Si el dato no está: anexo que lo indique. Si no se lee: pedir el contrato de nuevo, completo y legible.
- **Qué cambia la auditoría:** el código no mira la fecha de nacimiento ni el correo, que el art. 10 n.º 2 incluye. Un fiscalizador de la DT vería incompletos contratos sin esos datos. Choca con no guardar la edad: la plataforma puede revisar que el dato esté y guardar solo "cumple o no cumple la edad". "La obra que el Empleador le indique" no identifica lugar ni ciudad: observado. La sanción por omitir una estipulación del art. 10 no se verificó (el art. 506 fija multas generales de 1 a 60 UTM según el tamaño de la empresa). `[NO VERIFICADO]`
- **Prueba sugerida:** entrada: contrato firmado por ambos que no dice cada cuánto ni cómo se paga. Salida: observado, "El contrato no dice cada cuánto y cómo se paga", arreglo "Anexo que indique cada cuánto y cómo se paga". Segundo caso: el mismo dato presente pero ilegible en la foto: observado, arreglo "Pedir el contrato de nuevo, completo y legible".

## 3. `rut_valido`

- **Qué compara:** el dígito verificador del RUT del trabajador en el contrato.
- **Base legal verificada:** **sin respaldo en las fichas.** Es una validación aritmética del número, no una norma. El art. 10 n.º 2 exige individualizar a las partes, pero ninguna ficha lo conecta con el RUT. `[NO VERIFICADO]`
- **Observado o no apto (propuesta):** observado. Arreglo: corregir el RUT en el contrato.
- **Qué cambia la auditoría:** nada. Se aclara que un RUT válido no dice nada sobre si la persona puede trabajar: el RUT provisorio es identificador y no permiso (como inferencia, no como hecho verificado; ver `permiso_trabajo`).
- **Prueba sugerida:** entrada: contrato con un RUT cuyo dígito verificador no calza. Salida: observado "El RUT [valor] no es válido", con la cita del contrato. Segundo caso: el mismo RUT con puntos y guion bien puestos y dígito correcto: pasa.

## 4. `mismo_trabajador`

- **Qué compara:** el RUT del contrato con el de cada anexo y cada otro papel leído del legajo.
- **Base legal verificada:** sin norma específica en las fichas. Se apoya en que cada constancia es de cada trabajador y en la minimización de datos. `[NO VERIFICADO]`
- **Observado o no apto (propuesta):** observado. Muestra la diferencia y pide el papel que corresponde. Un papel genérico sin nombre ni RUT del trabajador tampoco se acepta (instrucción 05).
- **Qué cambia la auditoría:** nada en la regla. Debe cuidarse que la diferencia se muestre sin copiar datos de la otra persona a ningún campo, y que se aplique también a nombre cuando el papel no trae RUT.
- **Prueba sugerida:** entrada: el derecho a saber trae el RUT de otro trabajador de Pinturas Soto. Salida: observado, "[título del papel] trae el RUT X y el contrato, Y", arreglo "Pedir el papel que corresponde al trabajador".

## 5. `empleador_es_contratista`

- **Qué compara:** el RUT del empleador del contrato con el RUT del contratista del contrato marco. Se compara el RUT, no el nombre.
- **Base legal verificada:** CT art. 183-A inc. 1 (el contratista ejecuta la obra con trabajadores bajo su dependencia) e inc. 2 (si no se cumplen los requisitos de subcontratación, se entiende empleador al dueño de la obra); art. 183-B inc. 1 (la responsabilidad del mandante se limita al período en subcontratación).
- **Observado o no apto (propuesta):** no apto si ambos RUT están y no calzan. Si falta alguno de los dos: pregunta a una persona (observado).
- **Qué cambia la auditoría:** el mensaje no debe sugerir que el mandante es el empleador ni opinar sobre quién lo es: solo pide aclarar. Falta decidir si el marco permite subcontratistas del contratista y qué hace la plataforma con ellos. `[POR CONFIRMAR CON EL ABOGADO]`. Las fichas no verificaron la cadena de subcontratación más allá del primer nivel.
- **Prueba sugerida:** entrada: contrato firmado con un empleador cuyo RUT no es el de Pinturas Soto. Salida: no apto, "El empleador del contrato no es el contratista del contrato marco", arreglo "Aclarar quién es el empleador". Segundo caso: el empleador escrito como "Soto Pinturas SpA" con el mismo RUT: pasa.

## 6. `lugar_es_la_obra`

- **Qué compara:** el lugar de trabajo del contrato, o del anexo más nuevo firmado por ambas partes, con la obra y la dirección del contrato marco.
- **Base legal verificada:** CT art. 10 n.º 3 (naturaleza de los servicios y lugar o ciudad), art. 11 (las modificaciones constan por escrito y firmadas), art. 12 (el empleador puede alterar el sitio solo si son labores similares, dentro del mismo lugar o ciudad y sin menoscabo; el trabajador puede reclamar en 30 días hábiles), art. 5 incs. 2 y 3, art. 10 bis (obra o faena). DT Ord. 1469/2016.
- **Observado o no apto (propuesta):** observado: no dice qué obra es, o nombra otra y falta el anexo de traslado. Arreglo: anexo que nombra esta obra, con comuna y ciudad. **Cambia respecto de hoy**, que marca no apto cuando nombra otra obra. Si el contrato es por obra o faena, el traslado puede equivaler a un contrato nuevo: una persona lo revisa antes de aceptar el anexo.
- **Qué cambia la auditoría:** la ley no exige anexo "siempre": lo exige si el cambio sale del art. 12 o si el contrato dice "previo anexo". Pedirlo cuando el contrato no nombra esta obra es una regla de la plataforma y el mensaje lo dice así ("la ley exige un anexo en todos los casos" no se escribe). El cambio de faena de un solo día no necesita anexo. Un anexo sin las dos firmas no cuenta (esto ya lo hace el código). El anexo de traslado temporal debe decir qué pasa al terminar el traslado. `[NO VERIFICADO]` si Maipú y La Florida cuentan como "mismo lugar o ciudad".
- **Prueba sugerida:** entrada: contrato que dice "obra Condominio Los Aromos", sin anexo, y el marco es Edificio Torre B. Salida: observado, arreglo "Anexo de traslado a esta obra". Segundo caso: el mismo contrato con un anexo firmado solo por el trabajador: sigue observado y el mensaje avisa que el anexo no cuenta sin las dos firmas. Tercer caso: anexo firmado por ambos que nombra Edificio Torre B: pasa, y las fechas se miran en el anexo.

## 7. `funcion_cubre_faena`

- **Qué compara:** la función del trabajador (contrato o anexo más nuevo) con la faena contratada y su alcance (`contenido/obra/faenas.md`).
- **Base legal verificada:** CT art. 10 n.º 3 (el contrato determina la naturaleza de los servicios y puede señalar dos o más funciones) y art. 12 (alterar la naturaleza de los servicios solo si son labores similares). **Qué faena cubre qué función lo fija el contrato marco**, no la ley: es una regla de la obra y un juicio del modelo, no una comparación exacta.
- **Observado o no apto (propuesta):** apto si está escrita de otra forma pero cubre la faena ("maestro pintor"). Observado si es tan genérica que no se sabe qué hace ("jornal", "trabajos varios"): anexo que precisa la función. No apto si es de otro oficio: no se redacta nada hasta saber qué viene a hacer.
- **Qué cambia la auditoría:** nada nuevo, salvo el límite del art. 12: pasar a un trabajador a una labor que no es similar requiere su consentimiento y no se arregla con que el contratista firme un anexo. `[POR CONFIRMAR CON EL ABOGADO]`
- **Prueba sugerida:** entrada: función "jornal", faena de pintura. Salida: observado, arreglo "Anexo que precisa la función". Segundo caso: "pintor de terminaciones": apto sin molestar al contratista. Tercer caso: "gasfíter": no apto, la pregunta al contratista es qué viene a hacer.

## 8. `fechas_en_plazo`

- **Qué compara:** la fecha de inicio del trabajo en esta obra (la del contrato, o la del anexo de traslado si viene de otra obra) con el inicio y el término del contrato marco; y que el contrato diga cuánto dura.
- **Base legal verificada:** CT art. 10 n.º 6 (plazo del contrato); art. 10 bis (obra o faena determinada en su inicio y en su término; si es labor permanente no es contrato por obra); art. 159 n.º 4 (plazo fijo máximo de un año, dos para gerentes y profesionales; la segunda renovación lo hace indefinido) y n.º 5 (conclusión del trabajo); art. 163 inc. 3 (indemnización de 2,5 días por mes en contrato por obra de un mes o más); art. 183-B inc. 1 (la responsabilidad del mandante se limita al período en subcontratación). DT Ord. 954/9 de 2019 (hitos objetivos de inicio y término) y Ord. 4640 de 2015 (que el contratista tenga un contrato con plazo no vuelve por obra el contrato del trabajador).
- **Observado o no apto (propuesta):** observado si parte antes del marco sin anexo de traslado (arreglo: anexo con la fecha de inicio en esta obra), si no dice cuánto dura, o si dice "hasta el término de la obra" sin decir qué obra. **Apto con nota** si "hasta el término de la obra" nombra esta obra, pidiendo además el hito que le pone fin (lectura B de CON3; la decisión final es de una persona). **Apto con nota** si termina después del marco. Nunca no apto.
- **Qué cambia la auditoría:**
  - **Fecha de término de la obra.** Hoy la nota dice "queda habilitado en esta obra solo hasta el [fecha del marco]". Se debe escribir siempre "habilitado en esta obra hasta", y nunca "contrato vigente hasta" ni "el contrato termina": el mandante no pone término a un contrato ajeno (art. 183-A inc. 2). Si el contrato es por obra y el marco termina antes que la obra, el contrato no termina con el marco.
  - **Fecha del marco.** La auditoría calculó que los 180 días de la cláusula 3 desde 2026-11-02 llegan al 2027-05-01 y no al 30 de abril: son 179 días. Antes de fijar la fecha de habilitación hay que confirmar cuál es la del marco de la demo. Hay además una multa diaria por permanencia en esa cláusula.
  - **Cláusula 6.2 del marco.** Ata el contrato laboral al plazo del marco. La DT lo rechaza (Ord. 4640/2015) y sugiere injerencia. Si el marco termina antes, la obra no concluyó y no aplica el art. 159 n.º 5: quedan los arts. 161, 163 y 168, con solidaridad del mandante. Se corrige en la cláusula, no en la regla.
  - **Plazo fijo.** El código no mira el máximo del art. 159 n.º 4. Se propone agregarlo (ver "Reglas que hoy no existen").
  - **Prórroga y discontinuos.** La prórroga firmada antes del vencimiento es lícita; seguir tras el plazo o la segunda renovación vuelve indefinido el contrato. Los contratos discontinuos con el mismo trabajador pueden presumirse indefinidos (art. 159 n.º 4, según la auditoría), incluidos los técnicos.
  - Un contrato por obra de una etapa no puede encadenarse con otro por otra etapa de la misma obra (art. 10 bis inc. 2).
- **Prueba sugerida:** entrada: marco hasta 2027-04-30; contrato de Carlos Fuentes del 2026-12-07 al 2027-05-31. Salida: apto con la nota "queda habilitado en esta obra solo hasta el 2027-04-30" y sin frase sobre el término del contrato. Segundo caso: contrato que dice "hasta el término de la obra" sin nombrar la obra: observado, arreglo "Anexo que nombra esta obra". Tercer caso: contrato que empieza 2026-10-15 con marco desde 2026-11-02 y sin anexo de traslado: observado.

## 9. `sueldo_minimo`

- **Qué compara:** el sueldo base mensual del contrato (el vigente tras los anexos) con el ingreso mínimo que corresponde por **edad, jornada y fecha**; y que la forma de pago esté escrita.
- **Base legal verificada:**
  - Ley 21.830: $553.553 desde el 2026-05-01 para mayores de 18 y hasta 65 años (art. 1); $412.938 para menores de 18 y mayores de 65 (art. 2); reajuste el 2027-01-01 por la variación del IPC del INE entre el 2026-05-01 y el 2026-12-31 (art. 1 inc. 2), cuyo monto no figura en la ley. La auditoría matiza que el art. 6 reajusta también el monto menor, con decreto a más tardar el 2027-01-15.
  - CT art. 42 letra a (el sueldo no puede ser inferior al ingreso mínimo), art. 44 (jornadas parciales: proporcional), art. 40 bis (jornada de hasta 30 horas), art. 32 inc. 3 (base del recargo de horas extra si el sueldo es menor al mínimo).
  - DT Ord. 827/48 de 2025-12-30 y Ord. 355 de 2026-08-10: con jornada **sobre 30 horas** se compara con el mínimo **íntegro**; la proporción vale solo hasta 30 horas. La fórmula "mínimo por horas semanales dividido por 42" no se abrió: `[NO VERIFICADO]`. El Ord. 103/4 de 1998 es anterior a la Ley 20.281 y no debe citarse.
- **Observado o no apto (propuesta):** observado, con anexo que corrige el sueldo. **Cambia respecto de hoy**, que marca no apto. Alternativa: mantener no apto como criterio de obra, rotulado así (la ley no anula el contrato ni la plataforma debe decir que lo hace); es defendible porque el defecto es cierto y se repite en todos los trabajadores del contratista. Observado también si no hay forma de pago escrita (art. 10 n.º 4), si el pago es por día, a trato o por jornada parcial (se revisa lo pagado al cierre del mes, instrucción 08), o si la jornada es de 30 horas o menos y el sueldo es bajo la proporción (hasta que una persona confirme la fórmula).
- **Qué cambia la auditoría de lo que hoy hace el código:**
  1. El monto es una **constante** (`SUELDO_MINIMO`). Debe ser una tabla con fecha de inicio. Desde el 2027-01-01 y sin el monto nuevo cargado, la regla **no concluye**: queda como pregunta.
  2. No distingue **edad**: la plataforma no guarda la edad, así que usa el mínimo general y lo dice en la razón. Un mayor de 65 saldría con un falso "bajo el mínimo". Los menores de 18 no ingresan a construcción (ver `edad_minima`).
  3. La pregunta "¿es mensual y por jornada completa?" queda corta: la proporcionalidad es solo hasta 30 horas semanales; sobre 30 se compara con el mínimo íntegro aunque la jornada sea menor a la completa.
  4. Bonos, comisiones y trato no suman al sueldo base (art. 42 letra a), como ya dice la instrucción 04.
  5. **Horas extra:** si el sueldo es menor al mínimo, el recargo de 50% se calcula sobre el mínimo. La plataforma no calcula montos.
- **Prueba sugerida:** entrada: contrato por 42 horas semanales, sueldo base mensual de $500.000, revisión el 2026-12-19. Salida: observado, "El sueldo base del contrato es de $500.000. El ingreso mínimo mensual vigente es de $553.553", arreglo "Anexo que corrige el sueldo", con el rótulo de propuesta. Segundo caso: jornada de 30 horas y sueldo de $300.000: observado "pendiente de confirmar la proporción". Tercer caso: el mismo contrato de $553.553 revisado el 2027-01-05 sin el monto nuevo cargado: no concluye, queda una pregunta a una persona.

## 10. `jornada_en_horario`

- **Qué compara:** la jornada pactada con (a) el horario de la obra, que es del contrato marco (dato de obra, no ley), y (b) el máximo legal de horas semanales ordinarias.
- **Base legal verificada:** CT art. 22 y Ley 21.561: 45 horas hasta 2024-04-25, 44 hasta **2026-04-25**, **42 desde 2026-04-26**, 40 desde 2028-04-26. Art. 28: distribución en 5 o 6 días y máximo 10 horas ordinarias por día, hasta el 2028-04-25. Art. 34: la colación es de al menos media hora y no se cuenta como trabajada. Arts. 30 a 32: jornada extraordinaria. Art. 22 bis (ciclos de hasta 4 semanas) y art. 38 (sistemas excepcionales por resolución del Director del Trabajo, con tope de 3 años para obras). Transitorio primero de la Ley 21.561 (la rebaja no puede bajar las remuneraciones) y art. 24 de la Ley 21.755. DT Ord. 253/21 de 2026-04-16.
- **Observado o no apto (propuesta):** observado en dos casos: la jornada ordinaria pasa del máximo (arreglo: anexo que ajusta la jornada sin bajar el sueldo; el exceso no anula el contrato, es jornada extraordinaria por el art. 30); o una parte queda fuera del horario de la obra (más tarde, sábado, domingo) sin autorización escrita del administrador de obra (arreglo: anexo, o esa autorización). Nunca no apto.
- **Qué cambia la auditoría de lo que hoy hace el código:**
  1. El máximo (`HORAS_SEMANALES_MAXIMAS`) es una constante de 42. Debe ser una tabla por fecha de la consulta.
  2. **Colación:** el código resta una hora si ve "una hora de colación" y los minutos si ve "colación" con minutos, aunque la frase sea "colación imputable a la jornada". La propuesta es restarla solo si el contrato dice que no es imputable; si dice que es imputable, o no dice nada, no restar y preguntar. `[NO VERIFICADO]` cómo trata la DT una colación pactada como imputable.
  3. Faltan dos comprobaciones: máximo de 10 horas ordinarias por día, y distribución en 5 o 6 días con colación mínima de media hora.
  4. **Ciclos y jornadas excepcionales:** el código compara una sola semana contra 42. Si el contrato dice ciclo o promedio (art. 22 bis) o depende de una resolución, pregunta a una persona y no concluye. `[NO VERIFICADO]` si el tope de 45 horas del art. 22 bis también baja por etapas.
  5. Un contrato anterior al 2026-04-26 que dice 44 horas: pedir el anexo de ajuste o la constancia de que la jornada ya se ajustó (Ord. 253/21).
  6. **Horas extra (instrucción 04):** la frase "las horas extra solo cuentan si están pactadas por escrito" **es incorrecta**. Sin pacto escrito, las horas trabajadas sobre la jornada pactada con conocimiento del empleador igual son extraordinarias y se pagan con recargo de 50% (art. 32 inc. 2). El hallazgo correcto es "horas sobre la jornada pactada", con dos variantes: con pacto vigente (informativo) y sin pacto (observado, falta el pacto escrito de máximo 3 meses). Las acciones sobre horas extra prescriben en 6 meses (art. 510, según la auditoría). Cómo se acredita el "conocimiento del empleador" no se verificó: una marca en la asistencia es un indicio, no un hecho.
  7. La autorización escrita del administrador de obra para un turno especial o un sábado es un permiso de acceso entre mandante y contratista: no es el pacto de horas extra y no lo reemplaza.
- **Prueba sugerida:** entrada: horario de la obra de lunes a jueves de 8:00 a 17:30 y viernes de 8:00 a 16:00; contrato de lunes a viernes de 8:00 a 18:00 con una hora de colación no imputable (45 horas netas el 2026-12-19). Salida: observado, "La jornada del contrato suma más de 42 horas semanales sin contar la colación", arreglo "Anexo que ajusta la jornada". Segundo caso: la jornada del horario de la obra (41 horas netas): pasa. Tercer caso: la misma jornada más un sábado sin autorización: observado por quedar fuera del horario; con la autorización escrita y el total dentro de 42 horas: pasa.

## 11. `firmas_presentes`

- **Qué compara:** que el contrato y cada anexo tengan la firma del trabajador y la del empleador. Hoy el código solo mira que la firma esté presente en el contrato.
- **Base legal verificada:** CT art. 9 incs. 1, 3 y 4 (se firma por ambas partes en dos ejemplares; si el trabajador se niega, el empleador lo envía a la Inspección del Trabajo; sin escrito se presume lo que declare el trabajador). Ley 19.799 arts. 3 y 5 (la firma electrónica se mira como manuscrita; la simple vale "según las reglas generales"; la avanzada hace plena prueba). Código Civil arts. 1445 y 1448 y Código Penal arts. 193 y 197 (nadie firma por otro sin facultad). Criterio de la DT sobre firma simple (Ord. 6179/2016) y sobre la avanzada (Ord. 82/2025), solo por resúmenes.
- **Observado o no apto (propuesta):** observado: falta una de las dos firmas. Arreglo: pedir la firma. **Cambia respecto de hoy**, que marca no apto, y se unifica con la instrucción 01. Si el trabajador no tiene celular, se firma en papel: el contratista no puede aceptar ni firmar por él. Si el trabajador se niega a firmar, el agente no insiste al contratista: avisa al administrador de obra y deriva al abogado.
- **Qué cambia la auditoría:** que haya una firma no prueba que sea válida. En firma electrónica se registra "firmado con firma electrónica simple" y el medio de verificación, y no se marca como válida. Hoy la firma es un botón dentro de una sesión por enlace, sin segundo factor: es una firma simple débil. Se proponen: segundo factor, hash del documento, versión del consentimiento y copia al correo personal. Si el trabajador ya está en la obra sin contrato firmado, se alerta por los días corridos desde la incorporación (15 o 5). El contrato que firma solo el empleador no deja constancia de la voluntad del trabajador y la presunción del art. 9 inc. 4 juega a favor de este.
- **Prueba sugerida:** entrada: contrato con la firma del empleador y sin la del trabajador. Salida: observado, "Al contrato le falta la firma del trabajador", arreglo "Pedir la firma del trabajador". Segundo caso: anexo de traslado firmado solo por el trabajador: observado y el anexo no cuenta.

## 12. `legajo_completo`

- **Qué compara:** que estén en el legajo, firmados por el trabajador y legibles, los papeles de `legajo.md`: derecho a saber, entrega de EPP y entrega del reglamento interno; y que cada uno sea de la misma persona (ver `mismo_trabajador`), hable de su faena y tenga fecha no posterior al primer día de trabajo.
- **Base legal verificada:** DS 44 de 2024 art. 15 (información de riesgos "previo al inicio de las labores") y art. 56 (reglamento); CT arts. 153, 154, 156 y 184; Ley 16.744 art. 68 inc. 3; DS 594 art. 53; DS 76 art. 9 n.º 3. La ley exige la conducta del empleador, no la hoja firmada: **la hoja es prueba**.
- **Observado o no apto (propuesta):** observado: falta el papel, está sin firma del trabajador, no se lee, es de otra persona, el derecho a saber habla de otra faena, o la fecha es posterior al inicio. Arreglo: pedirlo firmado y dejarlo redactado. Nunca no apto por esta regla sola.
- **Qué cambia la auditoría:** los hallazgos se rotulan "falta la constancia de entrega", nunca "incumplimiento de la ley". El agente no da por entregado un EPP ni por informado un riesgo porque el papel exista: es un juicio sobre evidencia. El EPP es condicional (siempre en pintura) y el reglamento tiene la duda de tamaño; el código los exige a todos. Si el trabajador no aceptó el medio electrónico, se acepta la constancia en papel escaneada sin otra condición. El "firmado" del código es la firma del trabajador: la firma de quien entrega no se exige. El contenido mínimo del derecho a saber es el del art. 15 del DS 44, no el del DS 40 derogado. Para el reglamento, una constancia anterior vigente del mismo empleador podría aceptarse. `[POR CONFIRMAR CON EL ABOGADO]`
- **Prueba sugerida:** entrada: contrato apto y el derecho a saber y el reglamento firmados, EPP presente pero sin la firma del trabajador. Salida: observado, "Entrega de elementos de protección personal: falta la firma del trabajador", arreglo "Pedir la firma en: Entrega de elementos de protección personal". Segundo caso: los tres papeles firmados y con los datos calzando: apto. Tercer caso: un derecho a saber con fecha del día siguiente al inicio: observado.

---

## Reglas de habilitación que el código ya trae

### `edad_minima`

- **Qué compara:** la indicación "no cumple la edad mínima para la faena" que viene de la lectura del contrato u otro papel, a partir de la fecha de nacimiento escrita en un documento.
- **Base legal verificada:** CT arts. 13 letra b y 14 (15 años cumplidos como edad mínima de admisión; de 15 a 17 se exige autorización escrita, escolaridad, máximo 30 horas semanales, registro en 5 días y trabajo no peligroso); Decreto 1 de 2021 del Trabajo, art. 4 n.º 31 (actividades o faenas de la construcción) y n.º 7 (altura sobre 1,8 m, incluida la construcción de edificios en altura o sobre andamios).
- **Observado o no apto (propuesta):** no apto si es menor de 18 años: sin arreglo por anexo. Se informa al contratista y al administrativo de obra **sin decir la edad**. Observado si no se puede determinar por falta de fecha de nacimiento (que además es dato del art. 10 n.º 2).
- **Qué cambia la auditoría:** el mensaje "no cumple la edad mínima" es impreciso: la edad mínima de admisión es 15 años y lo que falla es la prohibición de la construcción para menores de 18. Debe citarse "Decreto 1 de 2021", no "la ley". El RUN no sirve para estimar la edad: es un número correlativo. La construcción figura como peligrosa en general, no solo en algunas faenas. La plataforma no guarda la edad ni la fecha de nacimiento.
- **Prueba sugerida:** entrada: contrato cuyo trabajador, según la fecha de nacimiento escrita, tiene 16 años. Salida: no apto, "No cumple la edad mínima para la faena. No se arregla con un anexo", sin la edad ni la fecha en ningún campo, y aviso al contratista y al administrativo de obra.

### `permiso_trabajo`

- **Qué compara:** si la persona es extranjera (pasaporte o RUT provisorio), que haya un documento que la habilite para trabajar y que cubra desde el primer día.
- **Base legal verificada:** Ley 21.325 art. 103 (solo se emplea a quien tenga permiso de residencia o permanencia que habilite para trabajar, o esté autorizado), art. 117 (multa al empleador por cada extranjero contratado, y el máximo si reincide en dos años), art. 50 (la permanencia transitoria no trabaja, salvo autorización excepcional); DS 296 de 2021 art. 45 (el certificado de residencia en trámite habilita solo si la subcategoría lo permite y mientras la solicitud esté pendiente).
- **Observado o no apto (propuesta):** no apto si no hay un documento que acredite que puede trabajar, o el documento no lo habilita o venció. La razón dice "no hay documento que acredite que puede trabajar en Chile", no "tiene RUT provisorio". Un certificado en trámite lo revisa una persona.
- **Qué cambia la auditoría:** hoy, un documento que no trae fecha de vigencia queda "no apto" (no dice hasta cuándo vale). Eso bloquea automáticamente al titular de un certificado en trámite, que por ley puede estar habilitado y no tiene fecha. Debe ir a una persona, y como no tiene fecha no se programan los avisos de 30 y 7 días: se programa una revisión periódica. El RUT provisorio como "no permiso" es una inferencia (HAB1). No se guarda nacionalidad ni tipo de visa. El contrato con quien no tiene permiso no es nulo; la plataforma no sugiere término del contrato ni lo califica como causal. La ley no impone al mandante un deber propio de verificar (en lo leído): es regla de la obra. `[NO VERIFICADO]` qué subcategorías habilitan.
- **Prueba sugerida:** entrada: persona identificada con pasaporte y RUT provisorio, sin otro papel. Salida: no apto, "no hay documento que acredite que puede trabajar en Chile", arreglo "Pedir el permiso de trabajo vigente". Segundo caso: permiso que habilita hasta 2027-03-31: apto con la nota "habilitado hasta el 2027-03-31". Tercer caso: certificado de residencia en trámite: queda pendiente de una persona, sin avisos de vencimiento.

### `examen_altura`

- **Qué compara:** si la función es en altura (fachadas, andamios, plataformas), que haya un examen vigente, del trabajador, con resultado apto y fecha de vigencia que cubra el ingreso.
- **Base legal verificada:** **ninguna específica.** CT art. 184 (deber general del empleador) y art. 183-E (deber del mandante con todos los que trabajan en su obra). La auditoría derribó la conclusión de HAB3 de que "no existe norma que exija el examen" por prematura: no se leyeron el DS 594, el DS 44 ni el compendio de la SUSESO. Queda **NO VERIFICADO**, en ambos sentidos. El umbral de 1,8 m sale de guías de la ISL y de una mutualidad y del Decreto 1 de 2021 (que es para menores).
- **Observado o no apto (propuesta):** observado, con la restricción visible "no puede trabajar en altura hasta presentar el examen". **No apto para la faena** solo si el contrato marco o el reglamento de la obra lo exigen por escrito, con esa cláusula como fuente; la cláusula décima del marco de la demo solo habla de "medidas de seguridad" y no lo pide. La auditoría dice que lo derribado no cambia el veredicto propuesto para el caso 13; lo leo como que se mantiene "observado" y lo marco para confirmar. **Cambia respecto de hoy**, que siempre marca no apto.
- **Qué cambia la auditoría:** la plataforma no dice "la ley exige el examen" ni "no hay norma". Dice "la obra lo pide" solo si el marco lo dice. La vigencia se lee del certificado, sin inventar plazo; si no trae fecha, pregunta. Se guarda solo "apto" y la fecha. El texto "de la mutual" se amplía a "organismo de salud reconocido" salvo que el marco diga otra cosa. Los avisos de vencimiento (30 y 7 días) quedan rotulados como regla de la obra.
- **Prueba sugerida:** entrada: función "pintor de fachadas" y ningún examen en el legajo, marco sin cláusula de examen. Salida: observado, "Falta el examen de altura física vigente de [nombre]", con la restricción de no subir a andamios ni fachadas. Segundo caso: examen "apto" con vigencia hasta 2027-06-30: pasa con nota "habilitado en altura hasta el 2027-06-30". Tercer caso: el marco exige el examen por escrito y no hay ninguno: no apto para la faena, con la cláusula citada.

---

## Reglas que hoy no existen y la auditoría hace pensar en agregar

Todas son propuesta y ninguna está verificada para entrar al código.

| Propuesta | Base | Resultado propuesto |
|---|---|---|
| Máximo del plazo fijo: un año (dos para gerentes y profesionales); la segunda renovación lo hace indefinido | CT art. 159 n.º 4 | Observado con nota. El efecto jurídico lo decide el abogado |
| Máximo de 10 horas ordinarias por día y distribución en 5 o 6 días | CT art. 28 | Observado (ver `jornada_en_horario`) |
| Horas sobre la jornada pactada, con y sin pacto escrito | CT arts. 30 a 32 | Informativo con pacto; observado sin pacto |
| Registro del contrato y de su término en la DT, dentro de 15 días | CT art. 9 bis, según la auditoría (texto no transcrito) | Nota o pregunta. No entra a código sin copiar el texto literal |
| Anexo por contrato por obra que cambia de obra | CT arts. 10 bis y 11 | Revisión de una persona |
| Plazos de aviso de término de un contrato: 3 días hábiles (6 por caso fortuito, 30 días en necesidades de la empresa), cotizaciones al último día del mes **anterior** al despido | CT arts. 162 y 161 | Es del contratista, no del mandante. Se explica en `agente/instrucciones/09-ausencias-y-termino.md`; no es una regla de ingreso |

## Lo que no tiene respaldo verificado

- La validación del RUT (`rut_valido`) y la regla de `mismo_trabajador`: no tienen norma en las fichas.
- Que "cubre la faena" (`funcion_cubre_faena`) sea una regla legal: es una regla de la obra.
- El texto del art. 9 bis, la sanción por omitir datos del art. 10, el art. 22 bis (tope de 45 horas), el cómputo del sábado y la fórmula proporcional del mínimo.
- Qué subcategorías migratorias habilitan para trabajar y si una constancia de Habilitación Laboral tiene base en una norma.
- Todo lo relativo al examen de altura.
- Los textos completos de los ordinarios de la DT: 789/15, 1028, 5861, 2965, 5554/2018, 825/2021.

## Relacionado

- [[legajo]]
- [[01-subcontratacion]]
- [[02-contrato-y-termino]]
- [[03-jornada-asistencia-sueldo]]
- [[05-habilitacion-extranjeros-menores-altura-antecedentes]]
- [[06-firma-electronica-y-prueba]]
- [[2026-12-19-auditoria-de-fichas]]
- `lib/reglas/fijas.ts`, `lib/reglas/jornada.ts`, `lib/reglas/legajo.ts`, `agente/instrucciones/04-validacion-cruzada.md`, `agente/instrucciones/05-documentos-de-ingreso.md`
