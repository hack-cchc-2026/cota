# Riesgo de no retener

Es la segunda parte de la pantalla `/riesgo`; la primera, si se puede retener, está en `retencion.md`.
Qué arriesga la constructora si paga el estado de pago completo y el contratista no les paga a sus
trabajadores. La pantalla es `/riesgo`; la cuenta está en `lib/reglas/no-retener.ts` y es código, sin
modelo. **Es una estimación para decidir, no una predicción ni una asesoría legal.**

## La idea en simple

1. La constructora responde por los sueldos y cotizaciones de la gente del contratista, por el
   tiempo que trabajaron en su obra (Código del Trabajo art. 183-B).
2. Si retiene, paga esa deuda con plata que de todos modos le iba a pagar al contratista (art. 183-C).
   No le agrega costo, mientras alcance.
3. Si no retiene, puede pagar dos veces: primero al contratista y después a los trabajadores.

La pantalla muestra tres cifras: lo que se arriesga, lo que hay que pagar si se retiene y lo que se
ahorra, siempre con "hasta" y como estimación, porque puede que la demanda nunca llegue. **El ahorro
existe solo si además se pagan los sueldos y las cotizaciones:** retener y no pagar no evita nada.

## Los escenarios

| Escenario | Qué suma | Norma |
|---|---|---|
| Retengo y pago la deuda | Solo lo que el estado de pago no alcance a cubrir | CT 183-C |
| Me cobran la deuda | La deuda, más reajustes e intereses | CT 183-B y 63; Ley 17.322 art. 22 |
| Hay despidos y demandan | Lo anterior, más un mes de aviso, años de servicio, recargo de 50 %, costas y defensa | CT 162, 163, 168 y 171 |
| El despido es nulo | Lo anterior, más los sueldos que corren hasta que se paguen las cotizaciones | CT 162 incisos 5 a 7 |

Normas leídas en LeyChile el 2026-12-19. Si no hay cotizaciones impagas, no aparece el despido nulo.

## El despido nulo alcanza a la constructora

Es el escenario más caro y **está confirmado con fallos de la Corte Suprema leídos completos** el
2026-12-19:

| Fallo | Qué resolvió |
|---|---|
| [Rol 38.399-2024](https://zytk3mcoaiv9yvqy.public.blob.vercel-storage.com/cl-uploads/wp-content/uploads/2025/12/CS-38399-2024-fVS2F5BoV414jSWhEzL7OeLFA2mXlh.pdf), 26-12-2025, y su [sentencia de reemplazo](https://zytk3mcoaiv9yvqy.public.blob.vercel-storage.com/cl-uploads/wp-content/uploads/2025/12/de-reemplazo-14-iIVt1b0cU7jDEesmKVuT1QxEwIVLqB.pdf) | Acoge la unificación: el despido nulo se extiende al mandante de una obra, aunque había ejercido los derechos de información y retención. Responde en forma subsidiaria |
| [Rol 45.107-2026](https://www.diarioconstitucional.cl/documentos/cuerpo/corte-suprema-rol-n45107-2026-unificacion-de-jurisprudencia-anonimizada-383114912-DOtGXibekusU0KpwRlEkQHoCkarI2p.pdf), 18-11-2026 | Declara inadmisible el recurso de la empresa principal: el tema está unificado desde el rol 1.618-2014, "sin variación" |

La razón de la Corte: el no pago de las cotizaciones "se originó en el ámbito que debe controlar" la
empresa principal. El límite de tiempo del art. 183-B no lo impide, porque el hecho que causa la
sanción ocurre durante la subcontratación. El Poder Judicial informó lo mismo en los roles
[9.499-2022](https://www.pjud.cl/prensa-y-comunicaciones/noticias-del-poder-judicial/89247) y
[134.550-2023](https://www.pjud.cl/prensa-y-comunicaciones/noticias-del-poder-judicial/97500)
(leídos en sus extractos oficiales, no completos).

Tres consecuencias para la pantalla:

1. **Retener no basta.** Si las cotizaciones siguen impagas al despedir, la constructora responde
   igual. Lo que evita el riesgo es que se paguen. Por eso dice "Retener y pagar".
2. **Informarse y retener igual sirve:** la responsabilidad pasa de solidaria a subsidiaria (art.
   183-D), o sea, primero se le cobra al contratista.
3. **Tiene un límite si el contratista quiebra:** en el rol 38.399-2024 los sueldos corrieron solo
   hasta la liquidación judicial, y ese mismo límite favoreció al mandante. La cuenta no lo
   descuenta.

**Cuánto es en un caso real.** En ese juicio había un solo trabajador, con un sueldo de $4.176.523.
Se ordenó pagar $11.489.989 por aviso previo, feriado y sueldos, más los sueldos entre el 10 de mayo
de 2022 y el 29 de mayo de 2023. Esa segunda parte son unos 12,6 meses, cerca de $52,8 millones
(cálculo propio; el fallo no da el total). Es un solo caso y con sueldo alto: muestra cómo opera la
regla, no cuánto se paga en promedio.

## Lo que viene de juicios reales

| Dato | Valor | Fuente |
|---|---|---|
| Demora si hay acuerdo | 169 días | UDP |
| Demora si hay sentencia | 329 días; el 32,5 % pasa de un año | UDP |
| Causas por despido que terminan en acuerdo | 57 % (36 % conciliación, 21 % avenimiento) | Observatorio Judicial |
| Sentencias por despido | 70 % acogidas, 30 % rechazadas | Observatorio Judicial |
| Sentencias con condena en costas | 33 %; de ellas, 88,4 % contra el demandado | Observatorio Judicial |
| Costas que paga el demandado | Mediana $450.000, promedio $601.258 | Observatorio Judicial |
| Costas que paga el trabajador | Mediana $300.000, promedio $424.881 | Observatorio Judicial |

- **UDP**: [Radiografía a la justicia laboral chilena](https://www.ciperchile.cl/wp-content/uploads/Radiografia-a-la-justicia-laboral-chilena.pdf),
  2026, páginas 8 a 10. Causas resueltas entre 2023 y 2025, de las que 86.942 son ordinarias. No
  cuenta la Corte ni la cobranza posterior.
- **Observatorio Judicial**: [Informe N° 87, Despido injustificado](https://observatoriojudicial.org/wp-content/uploads/2026/07/Informe-n%C2%B087-Despido-Injustificado.pdf),
  2026. 43.565 sentencias entre 2015 y 2025.

Límites: ninguno de los dos separa la subcontratación ni informa cuánta plata se condena a pagar.
Por eso los montos se calculan con la ley y los datos de la obra, no con un promedio de juicios.

## Cómo se deciden las costas

Normas leídas en LeyChile el 2026-12-20.

| Pregunta | Qué pasa | Norma |
|---|---|---|
| ¿La empresa perdió todo? | Paga las costas | CPC 144, que se aplica por CT 432 |
| ¿Tenía motivo plausible para litigar? | El tribunal puede eximirla, con expresión de motivos | CPC 144; CT 459 número 7 |
| ¿Ganó en parte? | Lo habitual es que cada parte pague las suyas | Se desprende de CPC 144 |

El juez siempre tiene que pronunciarse sobre las costas (CT 445). Dos juicios muestran que alcanzan a la
empresa principal: en el rol 6.669-2024 fueron $1.000.000 entre ambas demandadas, y en el rol
4.283-2023, $300.000 de un total de $1.000.000. Los casos están en `fuentes-de-retencion.json`.

## Lo que es estimado

Confirmado por el abogado como estimación el 2026-12-19. En pantalla se dice que es estimado.

| Dato | Valor | Por qué |
|---|---|---|
| Reajuste e interés juntos | 8 % al año | La tasa legal cambia todos los meses |
| Defensa en el juicio | $2.500.000 | Depende del abogado y de la causa |
| Sueldo, si la obra no lo tiene registrado | $750.000 | Se cambia en pantalla |
| Tiempo en la obra | 12 meses | Se cambia en pantalla |
| "Se alarga" | 18 meses | Juicio con recurso o cobranza |

La deuda que propone el agente entra como cotizaciones. Si incluye sueldos, se separa en
"Cambiar los datos", porque solo las cotizaciones impagas llevan al despido nulo.

## Por confirmar

- **Cuánto dura esa responsabilidad.** La ley la limita al tiempo trabajado en la obra (art. 183-B),
  así que el monto de los años de servicio puede ser menor.
- **Montos reales en subcontratación.** Se sacan leyendo una muestra de sentencias del Poder
  Judicial. Al repo va solo el resultado agregado, nunca nombres de personas.

## Lo que la cuenta no incluye

Multas de la Dirección del Trabajo, cotizaciones que se sigan acumulando, demandas por accidentes,
tope de 90 UF por sueldo (art. 172) ni lo que la constructora logre cobrarle después al contratista.
