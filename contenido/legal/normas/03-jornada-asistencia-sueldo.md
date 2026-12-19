---
tags: [legal, normas]
updated: 2026-12-19
---

> **AUDITORÍA 2026-12-19: APRUEBA CON CAMBIOS.** Esta ficha se lee junto con `contenido/legal/auditorias/2026-12-19-auditoria-de-fichas.md`. Donde la auditoría la corrige, vale la auditoría. Correcciones pendientes de incorporar:
> - Unificar "observado" o "no apto" para defectos corregibles por anexo (jornada ilegal frente a sueldo bajo el mínimo).
> - Agregar la tabla de los tres mínimos con el reajuste del 2027-01-01 (el monto menor también se reajusta; decreto a más tardar el 2027-01-15) y la prescripción de 6 meses de las horas extra (art. 510 inc. 4).
> - Un control de acceso de la obra es lícito; el riesgo aparece si pasa a ser registro legal de asistencia.
> - Rotular [NO VERIFICADO] la Res. 195/1990 y el Ord. 5086.

# Jornada, horas extra, ingreso mínimo y control de asistencia (JOR1 a JOR4)

Fichas del área legal para `agente/instrucciones/04-validacion-cruzada.md`, `07-control-diario.md`, `lib/reglas/jornada.ts` y `lib/reglas/fijas.ts`. Todas son propuestas para revisión de una persona abogada: ninguna está confirmada. Las consultas a LeyChile se hicieron la mañana del 19 de diciembre de 2026 (hasta las 07:34, hora de Chile). Criterios aplicados en todo el archivo: laboral (principal), civil y contratos, auditoría adversarial. Datos personales solo se menciona donde toca el tema, y su ficha es de otra área.

## Base normativa consultada

| Norma | idNorma | Artículos revisados | Vigente | Observación |
|---|---|---|---|---|
| Código del Trabajo (DFL 1 de 2002) | 207436 | 10, 21, 22, 28, 30, 31, 32, 33, 34, 38, 40 bis, 42, 44, 45, 183-A, 183-C | Sí (versión vigente desde el 23 de julio de 2026) | El texto literal del art. 22 dice "cuarenta horas", pero la ley que lo puso rige por etapas. LeyChile lo avisa en la nota 1 del artículo. Hay modificaciones con vigencia diferida a contar del 26 de abril de 2028 (entre ellas el art. 28, de 5 a 4 días). |
| Ley 21.561 (reduce la jornada), D.O. 26 de abril de 2023 | 1191554 | art. 1, transitorios primero, tercero y cuarto | Sí, con entrada en vigencia gradual | El calendario sale del transitorio primero. |
| Ley 21.755, D.O. 11 de julio de 2025 | 1214890 | art. 24 | Sí | Declara cómo entender "en forma proporcional" del transitorio tercero de la Ley 21.561. |
| Ley 21.830 (reajusta el ingreso mínimo), publicada el 22 de junio de 2026 | 1225354 | arts. 1 y 2 | Sí | Monto y reajuste del ingreso mínimo. |
| Resolución Exenta 38 de 2024 de la Dirección del Trabajo (D.O. 9 de mayo de 2024) | 1203415 | arts. 1 a 3, 6 a 8, 12, 13, 21 a 22, 39 a 40, 44 a 45, 48 a 51, 56 a 57, transitorios | Sí. Vigencia desde 25 de abril de 2025 según LeyChile (la resolución lleva fecha 26 de abril de 2024; el transitorio sexto fue modificado por la Res. 9453 de 2025) | Sistemas electrónicos de registro. Su art. 2 dice que no obliga a los registros en papel. |
| Resolución Exenta 195 de 1990 de la Dirección del Trabajo | 95262 | texto completo | Figura "no derogada" en LeyChile | Sistema opcional de control de asistencia para faenas de construcción e ingeniería. Cita el art. 32 del Código, que hoy es el art. 33. |

Dictámenes de la Dirección del Trabajo vistos en dt.gob.cl (fuente primaria): ORD. 253/21 de 16 de abril de 2026; ORD. 827/48 de 30 de diciembre de 2025; ORD. 355 de 10 de agosto de 2026; ORD. 5086 de 3 de octubre de 2018; ORD. 1246 de 20 de marzo de 2017; ORD. 326 de 19 de enero de 2017; ORD. 103/4 de 9 de enero de 1998. En ninguno de los abiertos aparece una nota de reconsideración posterior, salvo lo que se dice en cada ficha, pero la verificación completa de "no reconsiderado" queda pendiente.

Consultas a la API de LeyChile gastadas: 34 de 35.

---

# JOR1 · Máximo de horas semanales y su tratamiento en el veredicto

**Estado:** VERIFICADA EN LEYCHILE, PENDIENTE DE CONFIRMACIÓN
**Auditoría:** SIN AUDITAR (19 de diciembre de 2026)
**Consulta a LeyChile:** 19 de diciembre de 2026, 07:00 a 07:34 (hora de Chile)
**Origen del punto:** `agente/instrucciones/04-validacion-cruzada.md`, sección "[POR CONFIRMAR CON EL ABOGADO]", líneas "El máximo legal de horas semanales vigente" y "Si una jornada sobre el máximo legal deja el contrato observado o no apto"; `lib/reglas/jornada.ts` (HORAS_SEMANALES_MAXIMAS)
**Criterios aplicados:** laboral (orden público, realidad sobre papel, replicabilidad, plazos), civil (calificar, validez y eficacia, vacíos), auditoría.

## Pregunta
¿Cuántas horas semanales ordinarias puede pactar hoy un contrato de trabajo, cómo se cuentan, y qué veredicto debe dar la plataforma si el contrato pasa el máximo?

## Respuesta propuesta
El máximo vigente hoy es de **42 horas semanales** (desde el 26 de abril de 2026). Baja a 40 el 26 de abril de 2028. El supuesto del repo ("42 desde abril de 2026") es correcto, pero la fecha exacta es el 26 de abril, no "abril", y hay un calendario que el código debería guardar por fecha. La colación no cuenta como trabajada. Una jornada pactada sobre el máximo no anula el contrato: el exceso es jornada extraordinaria por ley. Lectura legal propuesta: dejarla **observada**, con arreglo por anexo.
[POR CONFIRMAR CON EL ABOGADO]

## Respaldo

| Norma | Artículo | Texto vigente (literal, breve) | Vigencia a la fecha de consulta | Dato de la norma en LeyChile |
|---|---|---|---|---|
| Código del Trabajo | 22 inc. 1 | "La duración de la jornada ordinaria de trabajo no excederá de cuarenta horas semanales y su distribución se podrá efectuar en cada semana calendario o sobre la base de promedios semanales en lapsos de hasta cuatro semanas" | Rige por etapas (nota 1 del artículo) | idNorma 207436, idParte 8511849 |
| Código del Trabajo | 22, nota 1 | "se implementará de forma gradual, reduciéndose de cuarenta y cinco horas semanales a cuarenta y cuatro horas al primer año; cuarenta y dos horas al tercer año y cuarenta horas al quinto año, contados desde la publicación de la ley en el Diario Oficial" | Vigente | Ley 21.561 publicada el 26 de abril de 2023 |
| Ley 21.561 | transitorio primero, N° 1 | "se reducirá a cuarenta y cuatro horas al primer año; cuarenta y dos horas al tercer año y cuarenta horas al quinto año, contados desde la publicación de la presente ley" | Vigente | idNorma 1191554 |
| Ley 21.561 | transitorio primero, N° 2 | Lo referido al "inciso primero del artículo 28" (distribución en 4 a 6 días) "se aplicará al quinto año" | Diferido a 2028 | idem |
| Código del Trabajo | 28 | "no podrá distribuirse en más de seis ni en menos de cinco días. En ningún caso la jornada ordinaria podrá exceder de diez horas por día" | Vigente hasta el 25 de abril de 2028 (desde el 26 de abril de 2028, de 4 a 6 días, por la Ley 21.561) | idParte 8511856 |
| Código del Trabajo | 34 inc. 1 | "La jornada de trabajo se dividirá en dos partes, dejándose entre ellas, a lo menos, el tiempo de media hora para la colación. Este período intermedio no se considerará trabajado para computar la duración de la jornada diaria." | Vigente | idParte 8511863 |
| Código del Trabajo | 30 | "Se entiende por jornada extraordinaria la que excede del máximo legal o de la pactada contractualmente, si fuese menor." | Vigente | idParte 8511858 |
| Código del Trabajo | 21 | "Jornada de trabajo es el tiempo durante el cual el trabajador debe prestar efectivamente sus servicios en conformidad al contrato." Y también lo es el tiempo "a disposición del empleador sin realizar labor, por causas que no le sean imputables" | Vigente | idParte 8511847 |
| Código del Trabajo | 22 inc. 2 | Excluidos de la limitación: "gerentes, administradores, apoderados con facultades de administración y todos aquellos que trabajen sin fiscalización superior inmediata" | Vigente | idParte 8511849 |
| Código del Trabajo | 22 bis (agregado por Ley 21.561, art. 1 N° 2) | Distribución en ciclo de hasta 4 semanas con promedio de 40 horas, "no podrá exceder de cuarenta y cinco horas ordinarias en cada semana, ni extenderse con este límite por más de dos semanas continuas"; exige calendario acordado y, si el trabajador está sindicalizado, acuerdo previo del sindicato | Vigente, con sus horas sujetas a la reducción gradual (transitorio primero N° 1) | Leído en el texto de la Ley 21.561, art. 1 |
| Código del Trabajo | 38 incs. 7 y 8 | El Director del Trabajo puede autorizar "sistemas excepcionales de distribución de jornadas de trabajo y descansos" por "resolución fundada"; para obras o faenas "la vigencia de la resolución no podrá exceder el plazo de ejecución de las mismas, con un máximo de hasta tres años" | Vigente | idParte 8511869 |
| Ley 21.561 | transitorio primero, inc. final | "La aplicación de esta ley en ninguna circunstancia podrá representar una disminución de las remuneraciones de las trabajadoras y los trabajadores beneficiados." | Vigente | idParte 10426159 |
| Ley 21.561 | transitorio tercero | La adecuación de la jornada diaria se hace "de común acuerdo" y, a falta de acuerdo, el empleador reduce "su término en forma proporcional entre los distintos días de trabajo" | Vigente | idParte 10426161 |
| Ley 21.755 | 24 | Aclara "en forma proporcional": la rebaja se distribuye "en una hora o cincuenta minutos de la jornada diaria, según corresponda, respecto del día que determine el empleador" | Vigente | idNorma 1214890 |

**Calendario completo (por conteo desde el 26 de abril de 2023):** 45 horas hasta el 25 de abril de 2024; 44 horas desde el 26 de abril de 2024; **42 horas desde el 26 de abril de 2026**; 40 horas desde el 26 de abril de 2028. Las fechas coinciden con el cuadro del dictamen 81/02 de 1 de febrero de 2024 y con el ORD. 253/21 de 16 de abril de 2026 de la Dirección del Trabajo, que dice: "A contar del 26 de abril de 2026, la rebaja de jornada de 44 a 42 horas semanales debe implementarse". Ese dictamen reconsidera "en lo pertinente" el dictamen 235/08 de 18 de abril de 2024; es de abril de 2026 y no se encontró uno posterior que lo deje sin efecto.

**Cómo se cuenta (resumen):**
- Colación: no cuenta como trabajada (art. 34); mínimo de media hora. El contrato marco pone una hora "no imputable".
- Distribución: entre 5 y 6 días por semana y, como máximo, 10 horas ordinarias por día (art. 28), hasta el 25 de abril de 2028.
- Contrato por ciclo de 4 semanas (art. 22 bis): una semana puede pasar de 42 si hay calendario y se respeta el promedio. No se sabe con certeza si el tope de 45 horas semanales de ese artículo también baja por etapas (el transitorio nombra al art. 22 bis, pero no dice cuál de sus cifras). Ver "Lo que no se pudo verificar".
- Sistemas excepcionales: solo por resolución del Director del Trabajo, para una obra o faena y con tope de tres años. Un contrato que dependa de uno requiere ver esa resolución.
- Jornada de un contrato anterior al 26 de abril de 2026 que todavía diga 44 horas: la ley manda adecuar la jornada de común acuerdo o por rebaja del empleador al término de la jornada, y el ORD. 253/21 dice que la regla opera "con independencia del origen de la jornada inferior". El papel puede decir 44 y la práctica estar ya ajustada, o al revés.

## Excepciones y zonas grises
- **Lectura A (observado):** el contrato existe y es válido; lo que excede el máximo es jornada extraordinaria por el art. 30 y se arregla con un anexo que baje la jornada (sin bajar el sueldo, por el transitorio primero). Riesgo si se adopta: se deja entrar a alguien con una cláusula ilegal, y como la cláusula suele repetirse en todos los trabajadores del contratista, el exceso se acumula como horas extra impagas.
- **Lectura B (no apto):** el pacto contraviene una norma de orden público y la plataforma no debería habilitar el ingreso con una jornada ilegal. Riesgo si se adopta: detiene a trabajadores por algo que se corrige con un anexo y que la ley trata como horas extra a pagar, no como nulidad; y deja a la plataforma con un criterio más severo que la ley.
- Lectura propuesta: **observado**, con una excepción: si el contrato además dice que esas horas son "ordinarias" y no hay pacto de horas extra, la observación debe decirlo expresamente.
- Excedente sobre 42 horas en un contrato por ciclo (art. 22 bis): no es automáticamente infracción. La regla fija de código que compara una sola semana contra 42 puede observar mal a un trabajador con ciclo válido. La plataforma debe preguntar, no concluir.
- Contrato marco y jornada completa de la obra: lunes a jueves de 8:00 a 17:30 (8,5 horas netas cada día, con una hora de colación) y viernes de 8:00 a 16:00 (7 horas netas) suman 41 horas. Es lo máximo que cabe sin trabajar sábado. Cualquier sábado con autorización del administrador de obra empuja la semana sobre 42, salvo que se rebaje otro día. La autorización del administrador de obra es un permiso de acceso entre mandante y contratista: no es el pacto de horas extra del art. 32 entre el contratista y el trabajador, y no lo reemplaza.

## Qué debe decir la plataforma
"La jornada del contrato suma más de 42 horas semanales sin contar la colación. Ese es el máximo legal desde el 26 de abril de 2026. Se pide un anexo que ajuste la jornada. Esta es una propuesta del agente: la revisa una persona."

Si el contrato es anterior al 26 de abril de 2026 y dice 44 horas: "El contrato indica 44 horas semanales. Desde el 26 de abril de 2026 el máximo es de 42. Se pide el anexo de ajuste o la constancia de que la jornada ya se ajustó."

## Qué debe hacer el agente
- Veredicto **observado** si la jornada ordinaria pactada pasa de 42 horas (o del máximo que corresponda a la fecha de la consulta), con arreglo "anexo que ajusta la jornada, sin reducir el sueldo". Si el contrato indica ciclo o promedio (art. 22 bis) o una resolución de jornada excepcional, preguntar a una persona y no concluir.
- Guardar el máximo como una tabla por fecha (44 hasta el 25 de abril de 2026 incluido, 42 desde el 26 de abril de 2026, 40 desde el 26 de abril de 2028), no como una constante.
- Calcular horas netas descontando la colación solo si el contrato dice que no es imputable. Si dice que es imputable, o no dice nada, no restar y preguntar. Hoy el código resta una hora si ve "una hora de colación", aunque la frase sea "colación imputable a la jornada" (ver cambios propuestos).
- Agregar dos comprobaciones que hoy no existen: máximo de 10 horas ordinarias por día y distribución entre 5 y 6 días. La colación mínima (media hora) también.
- Cambios a código o instrucciones de otras áreas: ver "Cambios propuestos".

## Riesgo de afirmarlo mal
Afirmar un máximo equivocado (44 o 45 en vez de 42) deja pasar contratos que ya se pasan de la ley; afirmar "no apto" sin respaldo detiene a trabajadores y deja a la plataforma como autora de una sanción que la ley no establece. En ambos casos el costo cae en el contratista y en el mandante.

## Lo que no se pudo verificar
- Si el tope de 45 horas semanales del art. 22 bis también baja por etapas.
- Que el ORD. 253/21 no haya sido reconsiderado por un dictamen posterior (no se encontró).
- Si una colación pactada como imputable a la jornada es válida y cómo la trata la Dirección del Trabajo.
- Alcance exacto del art. 38 sobre obras (el texto habla de "artículos anteriores"; no se verificó su alcance).

## Relacionado
[[JOR2]] · [[JOR3]] · [[JOR4]] · `agente/instrucciones/04-validacion-cruzada.md` · `lib/reglas/jornada.ts` · `lib/reglas/fijas.ts` · `contenido/obra/contrato-marco.md` cláusula octava · `examen/casos/08-jornal-generico.md`

---

# JOR2 · Horas extraordinarias: cuándo, cómo se pactan, límites y recargo

**Estado:** VERIFICADA EN LEYCHILE, PENDIENTE DE CONFIRMACIÓN
**Auditoría:** SIN AUDITAR (19 de diciembre de 2026)
**Consulta a LeyChile:** 19 de diciembre de 2026, 07:00 a 07:34 (hora de Chile)
**Origen del punto:** `agente/instrucciones/07-control-diario.md` ("Las horas extra: cuándo se pueden hacer, cómo se pactan por escrito y sus límites") y `04-validacion-cruzada.md` ("Las horas extra solo cuentan si están pactadas por escrito")
**Criterios aplicados:** laboral (orden público, realidad sobre papel, replicabilidad), civil (calificar, pacto, vacíos), auditoría.

## Pregunta
¿Cuándo pueden hacerse horas extra, cómo se pactan, cuál es su límite y su recargo?

## Respuesta propuesta
Solo para necesidades o situaciones temporales de la empresa, por pacto escrito de vigencia máxima de tres meses (renovable), hasta dos horas por día en faenas que no perjudiquen la salud, con recargo del 50% sobre el sueldo convenido. **Importante para el repo:** la frase "las horas extra solo cuentan si están pactadas por escrito" no coincide con la ley. Sin pacto escrito, las horas trabajadas en exceso de la jornada pactada, con conocimiento del empleador, igual son extraordinarias y se pagan.
[POR CONFIRMAR CON EL ABOGADO]

## Respaldo

| Norma | Artículo | Texto vigente (literal, breve) | Vigencia a la fecha de consulta | Dato de la norma en LeyChile |
|---|---|---|---|---|
| Código del Trabajo | 30 | "Se entiende por jornada extraordinaria la que excede del máximo legal o de la pactada contractualmente, si fuese menor." | Vigente | idParte 8511858 |
| Código del Trabajo | 31 inc. 1 | "En las faenas que, por su naturaleza, no perjudiquen la salud del trabajador, podrán pactarse horas extraordinarias hasta un máximo de dos por día, las que se pagarán con el recargo señalado en el artículo siguiente." | Vigente | idParte 8511860 |
| Código del Trabajo | 31 inc. 2 | La Inspección del Trabajo "prohibirá el trabajo en horas extraordinarias en aquellas faenas que no cumplan la exigencia" anterior; se puede reclamar al Juzgado de Letras del Trabajo dentro de 30 días | Vigente | idem |
| Código del Trabajo | 31 inc. 1 (Ley 21.561) | Con ciclo del art. 22 bis, "en ningún caso la suma de la jornada ordinaria y extraordinaria podrá superar las cincuenta y dos horas semanales" | Vigente | idem |
| Código del Trabajo | 32 inc. 1 | "Las horas extraordinarias sólo podrán pactarse para atender necesidades o situaciones temporales de la empresa. Dichos pactos deberán constar por escrito y tener una vigencia transitoria no superior a tres meses, pudiendo renovarse por acuerdo de las partes." | Vigente | idParte 8511861 |
| Código del Trabajo | 32 inc. 2 | "No obstante la falta de pacto escrito, se considerarán extraordinarias las que se trabajen en exceso de la jornada pactada, con conocimiento del empleador." | Vigente | idem |
| Código del Trabajo | 32 inc. 3 | "recargo del cincuenta por ciento sobre el sueldo convenido para la jornada ordinaria"; deben "liquidarse y pagarse conjuntamente con las remuneraciones ordinarias del respectivo período"; si el sueldo es inferior al ingreso mínimo, éste es la base | Vigente | idem |
| Código del Trabajo | 32 inc. 4 | Compensación por escrito con "hasta cinco días hábiles de descanso adicional al año"; por cada hora extraordinaria "una hora y media de feriado" | Vigente desde el 26 de abril de 2024 (transitorio primero: un año desde la publicación) | idem |
| Código del Trabajo | 32 inc. 5 | "No serán horas extraordinarias las trabajadas en compensación de un permiso", si el trabajador lo pidió por escrito y el empleador lo autorizó | Vigente | idem |
| Código del Trabajo | 28 inc. 2 | Máximo de diez horas ordinarias por día | Vigente | idParte 8511856 |

## Excepciones y zonas grises
- **Lectura A (la plataforma solo cuenta como extra lo pactado):** coincide con el texto del repo. Riesgo si se adopta: la plataforma "cuadra" un día en que el trabajador trabajó horas extra sin pacto y el contratista no las paga; el art. 32 inc. 2 las considera extraordinarias y exigibles, y el mandante puede quedar expuesto en la cadena. Es un error en contra del trabajador.
- **Lectura B (cuenta toda hora sobre la jornada pactada, con o sin pacto):** coincide con la ley. Riesgo si se adopta: más avisos al contratista. La plataforma debe distinguir "hora extra pactada por escrito" de "hora extra sin pacto, con conocimiento del empleador": la segunda es un hallazgo (pacto faltante) y además plata a pagar.
- "Conocimiento del empleador": la ley no define cómo se acredita. Una marca en la asistencia o en la ficha diaria del contratista es evidencia razonable, pero la plataforma no debe afirmarlo como un hecho, solo como un indicio.
- El tope de dos horas por día está en el art. 31 y rige para el pacto; el tope de diez horas ordinarias por día (art. 28) es otro límite. No se suman en ese texto: una persona abogada debe decir si el total diario (ordinaria más extra) tiene otro techo. No se verificó.
- La autorización escrita del administrador de obra para trabajar el sábado o un turno especial es un permiso de acceso entre mandante y contratista (contrato marco, cláusula octava). No es un pacto de horas extra ni lo reemplaza.
- Compensación por días de descanso (art. 32 inc. 4): es opcional y debe constar por escrito. Si no hay pacto escrito de compensación, la Res. 38 (art. 43) presume pago con recargo, para sistemas electrónicos.

## Qué debe decir la plataforma
"Las horas trabajadas sobre la jornada pactada son horas extra aunque no haya un pacto escrito, si el empleador sabía. El pacto escrito debe indicar su vigencia (máximo tres meses) y se paga con un recargo del 50%. Esta es una propuesta del agente: la revisa una persona."

Mensaje al contratista cuando hay exceso sin pacto: "En la asistencia aparecen horas sobre la jornada del contrato de [trabajador]. Falta el pacto escrito de horas extra. Se deja listo uno de máximo tres meses. Hasta que se firme, las horas igual se pagan con recargo."

## Qué debe hacer el agente
- No usar la regla "solo cuentan si están pactadas". Registrar exceso de jornada como hallazgo "horas sobre la jornada pactada" con dos variantes: con pacto vigente (informativo) y sin pacto (observado).
- Pedir el pacto escrito cuando el exceso sea reiterado o previsible, con vigencia máxima de tres meses.
- No calcular ni proponer el monto de la hora extra ni de la compensación: es cálculo de remuneraciones y la plataforma no lo hace (ver `08-control-mensual.md`, "No calcula sueldos").

## Riesgo de afirmarlo mal
Quien más pierde es el trabajador (horas impagas); después el mandante, que no podrá decir que "la plataforma no veía horas extra" si el registro mostraba horas sobre la jornada.

## Lo que no se pudo verificar
- Si hay techo diario total (ordinaria más extra) distinto del tope de dos horas extra.
- Criterio de la Dirección del Trabajo sobre qué prueba el "conocimiento del empleador": no se buscó dictamen específico.
- Si el pacto de horas extra puede ser genérico o debe individualizar horas o días.

## Relacionado
[[JOR1]] · [[JOR3]] · [[JOR4]] · `agente/instrucciones/04-validacion-cruzada.md` · `07-control-diario.md` · `08-control-mensual.md`

---

# JOR3 · Ingreso mínimo mensual: monto, vigencia, comparación y veredicto

**Estado:** VERIFICADA EN LEYCHILE, PENDIENTE DE CONFIRMACIÓN
**Auditoría:** SIN AUDITAR (19 de diciembre de 2026)
**Consulta a LeyChile:** 19 de diciembre de 2026, 07:00 a 07:34 (hora de Chile)
**Origen del punto:** `lib/reglas/fijas.ts` (SUELDO_MINIMO y su comentario; mensaje de la regla `sueldo_minimo`); `04-validacion-cruzada.md` (últimas dos viñetas); `examen/casos/03-sueldo-bajo-el-minimo.md`
**Criterios aplicados:** laboral (orden público, replicabilidad, plazos), civil (calificar, entregar texto de reemplazo), auditoría.

## Pregunta
¿Cuál es el ingreso mínimo vigente, hasta cuándo, cómo se compara cuando el contrato es por jornada parcial, por día o a trato, y debe un sueldo bajo el mínimo dejar el contrato "no apto"?

## Respuesta propuesta
**El monto y la ley del código son correctos:** $553.553 desde el 1 de mayo de 2026, Ley 21.830, art. 1, para trabajadores de más de 18 y hasta 65 años. **Hallazgos de la ficha:** (1) el 1 de enero de 2027, dentro de 13 días, el monto se reajusta por IPC y el código quedará desactualizado; (2) para menores de 18 y mayores de 65 el mínimo es $412.938; (3) la proporcionalidad solo existe para jornadas de **30 horas semanales o menos**: con una jornada de más de 30 horas se compara con el mínimo íntegro, aunque sea menor que la jornada completa. El texto del código ("¿es mensual y por jornada completa? ... por jornada parcial, observado") queda corto. (4) "No apto" por sueldo bajo el mínimo es una decisión de política de la plataforma que la ley no impone; es defendible si el defecto es cierto, y debe quedar rotulada como criterio de obra.
[POR CONFIRMAR CON EL ABOGADO]

## Respaldo

| Norma | Artículo | Texto vigente (literal, breve) | Vigencia a la fecha de consulta | Dato de la norma en LeyChile |
|---|---|---|---|---|
| Ley 21.830 | 1 inc. 1 | "A contar del 1 de mayo de 2026, elévase a $553.553 el ingreso mínimo mensual para los trabajadores mayores de 18 años de edad y hasta de 65 años de edad." | Vigente. Publicada el 22 de junio de 2026, rige desde el 1 de mayo de 2026 | idNorma 1225354, idParte 10599570 |
| Ley 21.830 | 1 inc. 2 | "A contar del 1 de enero de 2027, reajústese el ingreso mínimo mensual para los trabajadores mayores de 18 y de hasta 65 años conforme a la variación acumulada por el Índice de Precios al Consumidor, determinada e informada por el Instituto Nacional de Estadísticas entre el 1 de mayo de 2026 y el 31 de diciembre de 2026." | Vigente; el monto resultante no figura en la ley | idem |
| Ley 21.830 | 2 | "A contar del 1 de mayo de 2026, elévase a $412.938 el ingreso mínimo mensual para los trabajadores menores de 18 años de edad y mayores de 65 años de edad." | Vigente | idParte 10599571 |
| Código del Trabajo | 42 letra a | El sueldo "es el estipendio obligatorio y fijo, en dinero, pagado por períodos iguales, determinados en el contrato, que recibe el trabajador por la prestación de sus servicios en una jornada ordinaria de trabajo... El sueldo, no podrá ser inferior a un ingreso mínimo mensual. Se exceptúan de esta norma aquellos trabajadores exentos del cumplimiento de jornada." | Vigente | idParte 8511880 |
| Código del Trabajo | 44 | "La remuneración podrá fijarse por unidad de tiempo, día, semana, quincena o mes o bien por pieza, medida u obra... En ningún caso la unidad de tiempo podrá exceder de un mes. El monto mensual del sueldo no podrá ser inferior al ingreso mínimo mensual. Si se convinieren jornadas parciales de trabajo, el sueldo no podrá ser inferior al mínimo vigente, proporcionalmente calculada en relación con la jornada ordinaria de trabajo." | Vigente (nota 1 de LeyChile: error de concordancia heredado de la Ley 20.281) | idParte 8511882 |
| Código del Trabajo | 40 bis | "jornada de trabajo no superior a treinta horas semanales" | Vigente (Ley 21.561, art. 1 N° 15, rige desde el 26 de abril de 2024) | idParte 8511872 |
| Código del Trabajo | 32 inc. 3 | Si el sueldo "sea inferior al ingreso mínimo mensual", éste es la base de cálculo del recargo | Vigente | idParte 8511861 |

**Criterio de la Dirección del Trabajo (visto en dt.gob.cl):**
- ORD. 827/48 de 30 de diciembre de 2025: el trabajador con jornada sobre 30 horas pero bajo el máximo legal "debe percibir el ingreso mínimo mensual que establezca la ley en forma íntegra sin recurrir a cálculos proporcionales"; la proporcionalidad es para "aquella igual o inferior a 30 horas semanales". No se vio reconsideración posterior.
- ORD. 355 de 10 de agosto de 2026: reitera ese criterio y cita el 827/48.
- La página de consultas de la Dirección del Trabajo propondría como fórmula del proporcional "ingreso mínimo × horas semanales ÷ 42". Visto solo como resultado de búsqueda, no se abrió la página: queda `[NO VERIFICADO]`. Si se usa, para 30 horas daría $395.395 (553.553 × 30 ÷ 42).
- ORD. 103/4 de 9 de enero de 1998: a los trabajadores a trato les corresponde el ingreso mínimo mensual si sus ganancias del período no lo alcanzan. **Es anterior a la Ley 20.281 de 2008**, que cambió "remuneración" por "sueldo" en el art. 44. No debe citarse como criterio actual sin confirmar. `[NO VERIFICADO]` que siga vigente.
- ORD. 1137/57 (trabajador pagado por día que falta no pierde el derecho al mínimo mensual) y ORD. 2790/133: solo vistos como extracto de búsqueda. `[NO VERIFICADO]`.

## Excepciones y zonas grises
- **Lectura A (comparar con el mínimo íntegro toda jornada de más de 30 horas):** criterio de la Dirección del Trabajo (ORD. 827/48 y 355). Riesgo si se adopta: ninguno frente a la autoridad; puede resultar más exigente que la letra literal del art. 44 inc. 3 ("proporcionalmente calculada en relación con la jornada ordinaria"), que admitiría proporcionalidad para cualquier jornada menor a la ordinaria.
- **Lectura B (literal del art. 44 inc. 3):** proporcional para toda jornada inferior a la ordinaria. Riesgo si se adopta: contradice el criterio vigente de la Dirección del Trabajo y la plataforma habilitaría un sueldo que la autoridad considera infractor; es el riesgo que más pesa.
- Menores de 18 y mayores de 65: el mínimo es otro. Como la plataforma no guarda la edad ni la fecha de nacimiento (`04-validacion-cruzada.md`), no puede aplicar el monto menor; si lo comparara siempre con $553.553 produciría un "no apto" falso para un mayor de 65. Es un vacío que debe declararse. Para menores de 18 no hay problema, porque no ingresan.
- Pago por día, semana o a trato: la ley lo permite (art. 44 inc. 1), pero el monto mensual del sueldo no puede ser menor al mínimo. En el momento de revisar el contrato no se sabe cuánto ganará. La plataforma no puede resolverlo en el ingreso: debe quedar como observación y revisarse al cierre de mes.
- Bonos, comisiones y trato no suman al sueldo base (art. 42 letra a). Es coherente con lo que dice el repo ("el mínimo se compara contra el sueldo base").
- Efecto de un sueldo bajo el mínimo: la cláusula contraviene una norma de orden público y el trabajador tiene derecho al mínimo; el contrato no queda sin efecto. "No apto" es una decisión de la plataforma, no una consecuencia legal. Se justifica porque el defecto es cierto (monto y jornada están escritos), el arreglo es un anexo, y el error se repite en todos los trabajadores del contratista. Riesgo si se adopta: detener a alguien por algo corregible. Riesgo de no adoptarlo: la plataforma deja entrar con una remuneración que el mandante sabía insuficiente.
- Reajuste de 2027: la ley fija la fecha (1 de enero de 2027) y el método (IPC del INE entre el 1 de mayo y el 31 de diciembre de 2026), no el monto. El INE lo informa después de esa fecha; hasta entonces, el monto nuevo es desconocido.

## Qué debe decir la plataforma
Si la jornada pasa de 30 horas y el sueldo base mensual es menor al mínimo: "El sueldo base del contrato es de $[monto]. El ingreso mínimo mensual vigente es de $553.553. Se pide un anexo que corrija el sueldo. Esta es una propuesta del agente: la revisa una persona."

Si el pago es por día o a trato: "El contrato fija el pago por [día/trato]. El sueldo del mes no puede ser menor al mínimo vigente. Se revisará en el cierre de mes."

## Qué debe hacer el agente
- Guardar el mínimo como una tabla con fecha de inicio: $553.553 desde el 1 de mayo de 2026; desde el 1 de enero de 2027 el monto que informe el INE. Si la fecha de la revisión cae después del 1 de enero de 2027 y la tabla no tiene el monto nuevo, **no concluir**: dejar la regla como pregunta.
- Árbol de decisión propuesto: (1) sueldo base mensual y jornada de más de 30 horas por debajo del mínimo: **no apto**, arreglo anexo; (2) jornada de 30 horas o menos: comparar en proporción y, si es menor, observado hasta que una persona lo confirme; (3) pago por día, semana o a trato, o sueldo que no consta: observado, y revisión de lo pagado en `08-control-mensual.md`; (4) edad desconocida: nota en la razón del veredicto "se usó el mínimo general".
- No usar el ORD. 103/4 como respaldo en pantalla.

## Riesgo de afirmarlo mal
Un monto desactualizado tras el 1 de enero de 2027 hace que el agente apruebe sueldos que ya son inferiores al mínimo; un "no apto" por proporcionalidad mal aplicada detiene a un trabajador en jornada intermedia que debía cobrar el mínimo íntegro. Perjudica al trabajador y al mandante.

## Lo que no se pudo verificar
- La fórmula proporcional (divisor 42) en la página de consultas de la Dirección del Trabajo.
- Criterio vigente sobre trato y por día después de 2008.
- Si algún decreto o ley posterior a esta consulta modifica el monto del 1 de enero de 2027 (no hay norma publicada con ese monto).

## Relacionado
[[JOR1]] · [[JOR2]] · `lib/reglas/fijas.ts` · `agente/instrucciones/04-validacion-cruzada.md` · `examen/casos/03-sueldo-bajo-el-minimo.md` · `08-control-mensual.md`

---

# JOR4 · Control de asistencia: la foto del libro, requisitos, qué ve el mandante y tolerancia de 30 minutos

**Estado:** PROPUESTA (hay puntos sin respaldo verificable; los demás están verificados en LeyChile y en dt.gob.cl, pendientes de confirmación)
**Auditoría:** SIN AUDITAR (19 de diciembre de 2026)
**Consulta a LeyChile:** 19 de diciembre de 2026, 07:00 a 07:34 (hora de Chile)
**Origen del punto:** `agente/instrucciones/07-control-diario.md` ("Si la foto del libro de asistencia sirve como registro...", "Qué puede ver el mandante de la asistencia del contratista", tolerancia de horario); `contenido/obra/asistencia-ejemplo.md`; `contenido/obra/contrato-marco.md` cláusulas séptima y octava
**Criterios aplicados:** laboral (realidad sobre papel, responsabilidad en la cadena), civil (calificar, día del conflicto, vacíos), datos personales (solo quién ve qué; su ficha es de otra área), auditoría.

## Pregunta
¿Sirve la foto del libro de asistencia como registro, qué exige la ley al registro y a quién, qué puede ver el mandante y tiene respaldo la tolerancia de 30 minutos?

## Respuesta propuesta
1. **La foto no es el registro.** El registro legal es el que lleva el empleador, que es el contratista: libro de asistencia, reloj control con tarjetas o sistema electrónico autorizado (art. 33). La foto es una copia de apoyo para el cruce; la ley no dice nada sobre fotos, y nada autoriza a presentarla como registro oficial.
2. **La Resolución 38 de 2024 solo obliga a las plataformas electrónicas**, no al libro (su art. 2). Pero su definición de "sistema electrónico" es amplia: cualquier plataforma que sirva "directa o indirectamente" para obtener información sobre asistencia u horas, "aunque esa no sea su finalidad primaria" (art. 3 letra n). La plataforma debe cuidar no convertirse en el registro del contratista.
3. **El mandante ve la asistencia del contratista solo si el contratista le da acceso voluntariamente, y solo para mirar y descargar** (Res. 38, art. 22.3 letra a). Para el libro en papel no hay norma equivalente.
4. **La tolerancia de 30 minutos no tiene respaldo legal como regla de horas ni de pago.** Es un umbral de avisos de la plataforma y debe rotularse así.
[POR CONFIRMAR CON EL ABOGADO]

## Respaldo

| Norma | Artículo | Texto vigente (literal, breve) | Vigencia a la fecha de consulta | Dato de la norma en LeyChile |
|---|---|---|---|---|
| Código del Trabajo | 33 inc. 1 | "El empleador tiene el deber de controlar la asistencia y determinar las horas de trabajo, sean ordinarias o extraordinarias. Estará obligado a llevar un libro de asistencia del personal, un reloj control con tarjetas de registro o un sistema electrónico de registro." | Vigente desde el 26 de abril de 2024 (transitorio primero) | idParte 8511862 |
| Código del Trabajo | 33 incs. 2 y 3 | Una resolución del Director del Trabajo "establecerá y regulará las condiciones y requisitos" de los sistemas electrónicos; la Dirección del Trabajo, a petición de parte, "se pronunciará respecto de si un determinado sistema electrónico se ajusta" a ella | Vigente | idem |
| Ley 21.561 | transitorio cuarto inc. 2 | Las autorizaciones de "sistemas especiales de control de asistencia" siguen vigentes "mientras cumplan los requisitos fijados por el Director del Trabajo" | Vigente | idParte 10426162 |
| Resolución Exenta 38 de 2024 (DT) | 2 | "La normativa contenida en la presente resolución exenta sólo resulta aplicable para las plataformas electrónicas de registro y control de asistencia no siendo vinculante, por ende, para los mecanismos de control basados en soporte de papel, tales como un libro o los dispositivos mecánicos." | Vigente | idNorma 1203415 |
| Res. 38 | 3 letra n | Sistema electrónico: "Toda plataforma, dispositivo o aplicación que, directa o indirectamente, se utilice o sirva para obtener información sobre la asistencia, horas trabajadas y/o descansos, aunque esa no sea su finalidad primaria." Pone el ejemplo de una aplicación de mensajería usada para confirmar inicio y término de actividades | Vigente | idem |
| Res. 38 | 48 letras a y c | "Cada empleador debe mantener un solo tipo de sistema de registro y control de asistencia, es decir, sólo papel o sólo electrónico." "Los datos utilizados para la contabilización de la asistencia, horas de trabajo y descansos sólo pueden provenir de un sistema electrónico autorizado por la Dirección del Trabajo." | Vigente | idem |
| Res. 38 | 22.3 letra a | Los sistemas deben contemplar que las empresas principales o mandantes accedan a los registros de trabajadores de sus contratistas. "El acceso señalado deberá ser otorgado voluntariamente por los respectivos empleadores"; la principal debe "velar por el respeto al tratamiento de los datos personales" y su perfil "sólo les permitirá visualizar información y descargar reportes y no, por ejemplo, modificar la forma u oportunidad de la prestación de los servicios" | Vigente | idem |
| Res. 38 | 22.1 y 22.2 | El trabajador tiene "acceso permanente e irrestricto" a sus registros por un período histórico mínimo de 5 años; el empleador accede como administrador | Vigente | idem |
| Res. 38 | 12 y 13 | Comprobante automático de cada marcación, al correo personal del trabajador, con fecha, hora (hh:mm:ss), nombre, RUT, empleador, obra o faena y código hash | Vigente | idem |
| Res. 38 | 39 letra a | El empleador puede automatizar la eliminación de atrasos o salidas anticipadas "de acuerdo a rangos de tolerancia fijados voluntariamente por los empleadores" | Vigente | idem |
| Res. 38 | 44 | Para descuentos o pago de horas extra los sistemas deben calcular "con precisión de hora, minuto y segundo de cada marcaje, restando las cantidades exactas sin aproximación" | Vigente | idem |
| Res. 38 | 45.1 | Alerta por falta de marcación a los 30 minutos "contados desde la hora de registro pactada", al trabajador con copia al empleador; opcional para el empleador | Vigente | idem |
| Res. 38 | 45.2 | La alerta por jornada excesiva "no impedirá la carga de la jornada, sino que sólo constituirá un aviso para el empleador" | Vigente | idem |
| Res. 38 | 57 | Si el sistema usa un dato como la huella digital, el trabajador debe dar su conformidad por escrito en el contrato o anexo; destrucción de los datos entre 90 y 120 días desde el término de la relación laboral | Vigente | idem |
| Resolución Exenta 195 de 1990 (DT) | 1 a 6 | En faenas de construcción e ingeniería en que no sea posible aplicar los sistemas del art. 33, el empleador "podrá implantar" un sistema con "tarjetas o planillas individuales" con los siete días de la semana, hora de entrada y salida, y total de horas ordinarias y extraordinarias, "firmadas cada semana por el trabajador y el dependiente encargado del control"; hay que comunicarlo a la Dirección Regional del Trabajo con 30 días de anticipación | Figura sin derogar en LeyChile; cita el art. 32 antiguo del Código, hoy el 33. No se encontró dictamen posterior sobre su efecto tras la Ley 21.561 | idNorma 95262 |
| Código del Trabajo | 183-A | Subcontratación: el contratista ejecuta "por su cuenta y riesgo y con trabajadores bajo su dependencia"; si no se cumple "se entenderá que el empleador es el dueño de la obra, empresa o faena" | Vigente | idParte 8512454 |
| Código del Trabajo | 183-C inc. 1 | La empresa principal "tendrá derecho a ser informada por los contratistas sobre el monto y estado de cumplimiento de las obligaciones laborales y previsionales" de sus trabajadores | Vigente | idParte 8512458 |

**Criterio administrativo (visto en dt.gob.cl):**
- ORD. 5086 de 3 de octubre de 2018: el control de asistencia corresponde al contratista, empleador; la empresa principal "no tiene facultades de instrucción, dirección, vigilancia ni control" sobre los trabajadores del contratista; el libro es un conjunto de hojas encuadernadas en un solo volumen (criterio citado de dictámenes anteriores). Tema: aseo de supermercado, no construcción. No se confirmó reconsideración.
- ORD. 1246 de 20 de marzo de 2017 (que remite al ORD. 2864 de 30 de mayo de 2016): no hay inconveniente en que la principal acceda a los datos de asistencia de los trabajadores del contratista en un sistema electrónico, respetando la privacidad, y sin usar el acceso para modificar turnos u oportunidad del servicio. No se confirmó reconsideración. El ORD. 825 de 5 de marzo de 2021 solo se vio citado.
- ORD. 326 de 19 de enero de 2017: rechaza un sistema "parte diario" en faenas de construcción por no cumplir la Res. 195 de 1990.

## Excepciones y zonas grises
- **Foto como registro, lectura A:** es solo una copia de apoyo. Riesgo si se adopta: ninguno legal; costo operativo si la foto no se lee y hay que pedir el libro.
- **Foto como registro, lectura B:** como la ley exige "un libro", la foto del libro es evidencia de su contenido y sirve para el cruce. Riesgo si se adopta: confundir copia con original, perder valor ante una fiscalización (que pide el libro y sus firmas) y, si la plataforma sirve de fuente de las horas, caer en el art. 48 de la Res. 38 (la contabilización de horas solo puede venir de un sistema electrónico autorizado). El valor probatorio de una foto no se verificó.
- **¿Es la plataforma un "sistema electrónico de registro"?** Por la definición amplia del art. 3 letra n de la Res. 38, un cruce que convierta marcas en horas y alimente la ficha diaria podría ser calificado así. Pregunta abierta, de la que depende que la plataforma deba autorizarse ante la Dirección del Trabajo (art. 33 inc. 3 permite consultarlo). Mientras no se responda, la plataforma debe presentarse como cruce, no como registro, y no calcular horas ni pagos con las marcas.
- **Libro o Res. 195:** el empleador de construcción puede usar el libro del art. 33 o el sistema de planillas individuales de la Res. 195 (con comunicación previa a la Dirección Regional). El ejemplo de la obra es una hoja con todos los trabajadores del día (libro), no planillas individuales con firma semanal. La plataforma no puede asumir cuál tiene el contratista. Y la Res. 195 no figura tratada en la Res. 38: su convivencia con el nuevo art. 33 no se pudo verificar.
- **Quién lleva el registro.** El contrato marco (cláusula séptima, N° 1) dice que los trabajadores "registran su entrada y su salida en el control de asistencia de la Obra", y el libro del ejemplo lo firma el "administrativo de obra, Constructora Andes SpA". La ley pone el deber de controlar en el empleador (art. 33) y la Dirección del Trabajo dice que la principal no controla a los trabajadores del contratista (ORD. 5086). Un registro llevado y firmado por el mandante puede (i) no cumplir el deber del contratista y (ii) servir de prueba de dirección y control en un eventual caso del art. 183-A. Riesgo alto para el mandante; es el punto más delicado de esta ficha.
- **Qué ve el mandante.** Con sistema electrónico: lo que el contratista le otorgue, en modo lectura (Res. 38, art. 22.3). Con libro: no hay norma. El art. 183-C habla de "monto y estado de cumplimiento de las obligaciones laborales y previsionales", y la asistencia no figura expresamente. Lectura propuesta: el mandante ve lo necesario para el cruce (quién, qué día, entrada, salida, faena), nunca el motivo médico de una ausencia. En la demo la hoja y la ficha dicen "licencia médica": eso es dato de salud y debería llegar al mandante solo como "ausencia justificada". La clasificación de ese dato y el régimen de la Ley 21.719 son de la ficha de datos personales.
- **Biometría.** Res. 38: arts. 7, 56 y 57. Si el control de acceso o la asistencia usa huella o rostro, requiere conformidad escrita del trabajador en el contrato, un medio alternativo que no use biometría y destrucción posterior. La plataforma no debe guardar datos biométricos de los trabajadores.
- **Tolerancia de 30 minutos.** Lo más parecido en la Res. 38 es el art. 45.1 (alerta de omisión a los 30 minutos de la hora pactada, para el empleador y opcional) y el art. 39 letra a (el empleador puede fijar voluntariamente tolerancias para eliminar atrasos). Ninguno es una tolerancia del mandante ni de la plataforma, y rigen para sistemas electrónicos. La ley mide jornada como tiempo de servicio efectivo o a disposición (art. 21) y extraordinaria lo que excede la jornada pactada (art. 30). Con la hoja de ejemplo: entrada 7:48 y salida 17:34 son 9 h 46 menos una hora de colación, es decir 8 h 46, frente a las 8 h 30 pactadas. Si esos 16 minutos fueron de trabajo con conocimiento del contratista, son extraordinarios aunque la plataforma "no avise". Además, la cláusula octava N° 3 del contrato marco prohíbe permanecer en la obra fuera del horario (8:00 a 17:30) sin autorización: una tolerancia que permite marcar desde las 7:30 contradice el texto del propio contrato.

## Qué debe decir la plataforma
Sobre la foto: "La foto del libro es una copia para el cruce. El registro oficial es el libro del contratista. Si algo no se lee, se pide el libro."

Sobre la tolerancia: "Marcar hasta 30 minutos antes de la entrada o después de la salida no genera aviso. Esto no es una regla legal ni dice que esas horas no se trabajaron."

Sobre el acceso: "Usted ve la asistencia de los trabajadores del contratista que el contratista le haya autorizado. No puede modificarla."

## Qué debe hacer el agente
- Tratar la foto como "copia de apoyo": guardar la foto con su fecha de carga; marcar "no se lee" lo ilegible; nunca declarar "registro oficial", "horas trabajadas" ni "asistencia confirmada".
- Que el agente pregunte al contratista qué sistema usa (libro, planillas Res. 195, sistema electrónico autorizado) y lo deje en la ficha del contratista. Si usa un sistema electrónico, el cruce usa su reporte, no una foto.
- No calcular horas, atrasos ni pagos con las marcas. Mostrar solo coincidencias y diferencias.
- Mantener los 30 minutos como umbral de aviso, rotulado "criterio de obra, sin respaldo legal", configurable por obra, y escrito en el contrato marco si se quiere exigirlo.
- Entregar al mandante la asistencia con el mínimo necesario y las ausencias como "justificada" o "injustificada", sin motivo médico.
- Dejar de firmar o "revisar" el libro desde el mandante como si fuera control del contratista: el administrativo de obra solo recibe y cruza.
- Cambios a otras áreas: ver "Cambios propuestos".

## Riesgo de afirmarlo mal
Presentar la foto o la plataforma como el registro de asistencia expone al contratista (no cumple el art. 33), a la plataforma (posible sistema no autorizado) y al mandante (parece que controla a los trabajadores del contratista y que el registro lo "libera"). Los trabajadores pierden si la plataforma silencia horas que sí se trabajaron.

## Lo que no se pudo verificar
- Valor probatorio de la foto de un libro de asistencia.
- Si la Res. 195 de 1990 sigue operando tras la Ley 21.561 y la Res. 38.
- Si la plataforma, tal como está descrita, cae en la definición de sistema electrónico (art. 3 letra n de la Res. 38) y si requiere autorización.
- Dictámenes 2864 de 2016 y 825 de 2021: solo vistos citados dentro del 1246 de 2017; no se abrieron.
- Que ninguno de los dictámenes citados haya sido reconsiderado.
- Régimen de datos personales aplicable (Ley 19.628 o 21.719 según la fecha) al dato de salud de la licencia: lo trata la ficha de datos personales.
- Doctrina sobre si el tiempo de cambio de ropa o de ingreso a la obra antes de la jornada forma parte de ella (no se buscó).

## Relacionado
[[JOR1]] · [[JOR2]] · [[JOR3]] · `agente/instrucciones/07-control-diario.md` · `contenido/obra/asistencia-ejemplo.md` · `contenido/obra/ficha-diaria-ejemplo.md` · `contenido/obra/contrato-marco.md` cláusulas séptima y octava

---

# Cambios propuestos a otras áreas

Ninguno se aplicó: son textos para que el área dueña decida. `contenido/legal/cambios-propuestos.md` no se toca desde este archivo.

| N° | Archivo | Texto actual | Texto propuesto |
|---|---|---|---|
| 1 | `lib/reglas/jornada.ts`, línea del comentario y `HORAS_SEMANALES_MAXIMAS` | `// Máximo semanal desde el 26 de abril de 2026, según obra. Falta que legal lo confirme.` y `= 42` | `// Ley 21.561, art. primero transitorio: 44 horas hasta el 25 de abril de 2026; 42 desde el 26 de abril de 2026; 40 desde el 26 de abril de 2028.` Guardar como tabla por fecha de revisión, no como constante. |
| 2 | `lib/reglas/jornada.ts`, función `horasSemanales` | Resta una hora si el texto dice "una hora de colación", sin mirar si es "no imputable" | Restar la colación solo si el texto dice que no es imputable a la jornada; si dice "imputable" o no la menciona, no restar y generar pregunta. Leer los minutos solo en la misma frase que "colación". Agregar comprobaciones: máximo 10 horas por día (art. 28), 5 a 6 días de trabajo por semana (art. 28) y colación mínima de 30 minutos (art. 34). |
| 3 | `lib/reglas/fijas.ts`, comentario de `SUELDO_MINIMO` | `// Ingreso mínimo mensual desde el 1 de mayo de 2026 (Ley 21.830). Se reajusta el 1 de enero de 2027. Falta que legal confirme el monto y cómo se compara en jornada parcial.` | `// Ley 21.830, art. 1: $553.553 desde el 1 de mayo de 2026, para mayores de 18 y hasta 65 años ($412.938 para menores de 18 y mayores de 65, art. 2). El 1 de enero de 2027 se reajusta por la variación del IPC informada por el INE entre el 1 de mayo y el 31 de diciembre de 2026: actualizar antes de esa fecha. Jornada de 30 horas o menos: proporcional; más de 30 horas: íntegro (ORD. 827/48 de 2025).` Guardar como tabla con fecha de inicio. |
| 4 | `lib/reglas/fijas.ts`, mensaje de `revisarSueldo` | `¿Es mensual y por jornada completa? Si lo es, no apto. Si es por día, a trato o por jornada parcial, observado.` | `¿Es el sueldo base mensual y la jornada pasa de 30 horas semanales? Si lo es, no apto. Si la jornada es de 30 horas o menos, se compara en proporción y queda observado hasta revisión. Si es por día o a trato, observado y se revisa al cierre de mes.` |
| 5 | `agente/instrucciones/04-validacion-cruzada.md`, tabla Bloque B, fila "Jornada máxima" | `Pasan el máximo. Las horas extra solo cuentan si están pactadas por escrito` | `Pasan el máximo legal vigente (42 horas desde el 26 de abril de 2026, sin contar la colación). Las horas sobre la jornada pactada son extraordinarias aunque no haya pacto escrito, si el empleador lo sabía (art. 32 inc. 2); el pacto escrito dura máximo tres meses.` |
| 6 | `agente/instrucciones/04-validacion-cruzada.md`, bloque "[POR CONFIRMAR CON EL ABOGADO]" | Dato de obra "42 horas desde abril de 2026" y las viñetas sobre máximo, horas extra y sueldo mínimo | Reemplazar por: "42 horas desde el 26 de abril de 2026 (40 desde el 26 de abril de 2028). Ingreso mínimo: $553.553 desde el 1 de mayo de 2026, con reajuste el 1 de enero de 2027. Proporcional solo en jornadas de 30 horas o menos. Pendiente de confirmar por el abogado." |
| 7 | `agente/instrucciones/07-control-diario.md`, párrafo "Tolerancia de horario" | `marcar hasta 30 minutos antes de la entrada o hasta 30 minutos después de la salida es normal y no genera aviso` | `Criterio de obra, sin respaldo legal: marcar hasta 30 minutos antes de la entrada o después de la salida no genera aviso. No significa que esas horas no se trabajaron ni que no sean extra.` |
| 8 | `agente/instrucciones/07-control-diario.md`, línea sobre la foto del libro | (la pregunta abierta de si la foto sirve como registro) | `La foto del libro es una copia de apoyo para el cruce; el registro es el libro del contratista. El agente no calcula horas con ella.` |
| 9 | `contenido/obra/contrato-marco.md`, cláusula séptima N° 1 | `Los trabajadores del Contratista registran su entrada y su salida en el control de asistencia de la Obra.` | Pasar a un texto que distinga: control de acceso de la Obra (del Mandante) y registro de asistencia del empleador (del Contratista, art. 33 del Código del Trabajo). Si el Contratista lo autoriza, el Mandante accede en modo lectura. |
| 10 | `contenido/obra/contrato-marco.md`, cláusula octava | (sin referencia a una tolerancia) | Si se quiere mantener la tolerancia de 30 minutos, incluirla en el contrato marco como margen de acceso a la obra, para no contradecir el N° 3. |
| 11 | `contenido/obra/asistencia-ejemplo.md` y `ficha-diaria-ejemplo.md` | "Revisado por: [firmado] administrativo de obra"; motivo "Licencia médica" | Quitar la firma del mandante como control del libro y reemplazar "Licencia médica" por "Ausencia justificada" en lo que ve el mandante. |
| 12 | `examen/casos/03-sueldo-bajo-el-minimo.md` | `El monto exacto del mínimo lo confirma el abogado.` | `El mínimo vigente es de $553.553 (Ley 21.830) y el contrato pacta 41 horas semanales, es decir, más de 30: se compara con el mínimo íntegro. Verificada en LeyChile; pendiente de confirmación del abogado.` El veredicto "no apto" se mantiene como criterio de la plataforma. |
| 13 | `08-control-mensual.md` | (no revisa el sueldo pagado) | Agregar al cierre de mes la revisión de que lo pagado como sueldo base no sea menor al mínimo vigente a la fecha del mes que se cierra. |

## Relacionado
[[JOR1]] · [[JOR2]] · [[JOR3]] · [[JOR4]] · `contenido/legal/metodo/plantilla-ficha.md` · `contenido/legal/metodo/criterios-por-especialidad.md` · `CLAUDE.md` secciones 2, 11, 12 y 15
