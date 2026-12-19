# Riesgo de no retener

Qué arriesga la constructora si paga el estado de pago completo y el contratista no les paga a sus
trabajadores. La pantalla es `/riesgo`; la cuenta está en `lib/reglas/riesgo.ts` y es código, sin
modelo. **Es una estimación para decidir, no una predicción ni una asesoría legal.**

## La idea en simple

1. La constructora responde por los sueldos y cotizaciones de la gente del contratista, por el
   tiempo que trabajaron en su obra (Código del Trabajo art. 183-B).
2. Si retiene, paga esa deuda con plata que de todos modos le iba a pagar al contratista (art. 183-C).
   No le agrega costo, mientras alcance.
3. Si no retiene, puede pagar dos veces: primero al contratista y después a los trabajadores.

Se dice "riesgo que evita", no "ahorro": puede que la demanda nunca llegue.

## Los escenarios

| Escenario | Qué suma | Norma |
|---|---|---|
| Retengo y pago la deuda | Solo lo que el estado de pago no alcance a cubrir | CT 183-C |
| Me cobran la deuda | La deuda, más reajustes e intereses | CT 183-B y 63; Ley 17.322 art. 22 |
| Hay despidos y demandan | Lo anterior, más un mes de aviso, años de servicio, recargo de 50 %, costas y defensa | CT 162, 163, 168 y 171 |
| El despido es nulo | Lo anterior, más los sueldos que corren hasta que se paguen las cotizaciones | CT 162 incisos 5 a 7 |

Normas leídas en LeyChile el 2026-12-19. Si no hay cotizaciones impagas, no aparece el despido nulo.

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

## Lo que es supuesto (por confirmar por el abogado)

| Supuesto | Valor | Por qué |
|---|---|---|
| Reajuste e interés juntos | 8 % al año | La tasa legal cambia todos los meses |
| Defensa en el juicio | $2.500.000 | Depende del abogado y de la causa |
| Sueldo, si la obra no lo tiene registrado | $750.000 | Se cambia en pantalla |
| Tiempo en la obra | 12 meses | Se cambia en pantalla |
| "Se alarga" | 18 meses | Juicio con recurso o cobranza |

La deuda que propone el agente entra como cotizaciones. Si incluye sueldos, se separa en
"Cambiar los datos", porque solo las cotizaciones impagas llevan al despido nulo.

## Por confirmar

- **Que la nulidad del despido alcance a la empresa principal.** Es el escenario más caro. Lo
  sostienen fallos de unificación de la Corte Suprema conocidos solo por prensa jurídica (Diario
  Constitucional, noviembre de 2025 y enero de 2026): falta leerlos.
- **Cuánto dura esa responsabilidad.** La ley la limita al tiempo trabajado en la obra (art. 183-B),
  así que el monto de los años de servicio puede ser menor.
- **Montos reales en subcontratación.** Se sacan leyendo una muestra de sentencias del Poder
  Judicial. Al repo va solo el resultado agregado, nunca nombres ni causas identificables.

## Lo que la cuenta no incluye

Multas de la Dirección del Trabajo, cotizaciones que se sigan acumulando, demandas por accidentes,
tope de 90 UF por sueldo (art. 172) ni lo que la constructora logre cobrarle después al contratista.
