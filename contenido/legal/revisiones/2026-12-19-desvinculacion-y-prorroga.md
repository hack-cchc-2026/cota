---
tags: [legal, revision, desvinculacion, prorroga, propuesta]
updated: 2026-12-19
---

# Revisión legal: desvinculación y prórroga de contratos

**Estado:** PROPUESTA. Todo `[POR CONFIRMAR CON EL ABOGADO]`.
**Fecha:** 19 de diciembre de 2026.
**Qué se revisó:** lo que entró hoy a `main` con reglas legales: `contenido/legal/desvinculacion.json` y `lib/reglas/desvinculacion.ts` (revisión previa a una desvinculación), y `lib/reglas/parte.ts` con `agente/instrucciones/07-control-diario.md` (anexos de prórroga del parte de la mañana).
**Verificación:** Código del Trabajo arts. 159, 161, 162 y 163 leídos hoy en LeyChile (idNorma 207436), texto vigente. El plazo de 10 días hábiles del finiquito (art. 177) viene de la auditoría del 2026-12-19, no releído aquí.

## 1. Lo que ya está bien

- El código nunca dice que algo "es legal": concluye "frenar", "con riesgos" o "sin impedimentos a la vista", y todo va marcado por confirmar.
- Causales, artículos y la regla de inasistencia (dos días seguidos, dos lunes en el mes o tres días en el mes) coinciden con la ley.
- Cotizaciones hasta el último día del mes anterior, con comprobantes, y el efecto de que el despido no pone término al contrato (art. 162 inc. 5): correcto.
- Fuero con autorización previa del juez (arts. 174 y 201): correcto.

## 2. Corregido en `desvinculacion.json` (carpeta de legal)

| N.º | Qué decía | Qué dice la ley | Corrección |
|---|---|---|---|
| J1 | La licencia médica **impide** cualquier término | El art. 161 inc. final prohíbe invocar **solo** necesidades de la empresa (y el desahucio) con licencia | `impide: false`; el texto dice que con necesidades de la empresa la ley lo prohíbe y en las demás se revisa con el abogado. Frenar todo era peligroso: si se frena un vencimiento de plazo y el trabajador sigue trabajando, el contrato se vuelve indefinido (art. 159 n.º 4) |
| J2 | Carta "dentro de 3 días hábiles" para toda causal | Con necesidades de la empresa el aviso es **a lo menos 30 días antes**, o se paga un mes en su lugar (art. 162 inc. 4) | Plazo de la carta separado por causal |
| J3 | La carta no pedía el monto | Con necesidades de la empresa, y en obra cuando corresponde indemnización, la carta debe indicar "precisamente, el monto total a pagar" (art. 162 inc. 4) | Agregado |
| J4 | Faltaba lo del finiquito en la carta | El aviso debe decir si el finiquito será presencial o electrónico, que lo electrónico es voluntario, y que puede formular reserva de derechos (art. 162, inciso sobre finiquito) | Agregado |
| J5 | Finiquito "por confirmar", sin indemnización de obra | Contrato por obra de un mes o más terminado por conclusión de la obra: 2,5 días de remuneración por mes trabajado y fracción superior a 15 días (art. 163 inc. 3). Plazo: 10 días hábiles (art. 177, según la auditoría) | Agregados plazo, ministros de fe y la indemnización de obra |
| J6 | Cotizaciones sin salida | Se convalida pagando y comunicándolo por carta certificada con el comprobante (art. 162 inc. 6) | Agregado en "qué hacer" |
| J7 | Fuero sin límite de causal | El juez solo puede autorizar por vencimiento del plazo, conclusión de la obra o art. 160; no por necesidades de la empresa (art. 174) | Agregado al texto |

## 3. Cambios de código que se piden a agente (no aplicados: no es carpeta de legal)

**A. `lib/reglas/desvinculacion.ts`**
1. **Licencia con necesidades de la empresa debe frenar.** Hoy, con `impide: false`, una licencia en curso con causal 161 queda solo como riesgo. Propuesto: si `causal.no_con_licencia_medica && e.licenciaMedica === true`, agregar a `impedimentos` (frena).
2. **Cotizaciones solo para las causales con carta.** El art. 162 inc. 5 rige para los arts. 159 n.º 4, 5 y 6, 160 y 161, no para el mutuo acuerdo. Propuesto: revisar `cotizacionesPendientes` solo si `causal?.carta !== false`.
3. **Prueba nueva** en `desvinculacion.test.ts` para cada uno de los dos casos.

**B. `lib/reglas/parte.ts` y `agente/instrucciones/07-control-diario.md`: prórroga. Es el hallazgo más grave.**
El parte propone un anexo de prórroga siempre que la faena sigue después del vencimiento del contrato. La ley (art. 159 n.º 4, leído hoy):
- "El hecho de continuar el trabajador prestando servicios con conocimiento del empleador después de expirado el plazo, lo transforma en contrato de duración indefinida."
- "Igual efecto producirá la **segunda renovación** de un contrato de plazo fijo."
- Más de dos contratos a plazo con 12 meses de servicio o más en un período de 15 meses: se presume indefinido.
- El plazo fijo no puede exceder de un año.

Por lo tanto:
1. **"Entró con contrato vencido: trae redactado el anexo de prórroga" (instrucción 07, línea 45) está mal.** Si ya trabajó después del vencimiento con conocimiento del empleador, el contrato es indefinido por ley y un anexo posterior no lo devuelve a plazo fijo. Propuesto: "Entró con contrato vencido: avisar al contratista que, según el art. 159 n.º 4, el contrato podría haberse vuelto indefinido. No proponer prórroga; revisar con el abogado."
2. **La prórroga se propone solo antes del vencimiento** y solo si es la **primera** renovación de un contrato a plazo fijo, y si con ella el total no pasa de un año. Si ya hubo una renovación, decir: "Una segunda renovación lo vuelve indefinido (art. 159 n.º 4)."
3. **Contrato por obra no se prorroga por fecha.** Termina con la conclusión de la obra (art. 159 n.º 5). Si un contrato "por obra" trae fecha de término, es una señal a revisar, no algo que se prorrogue.
4. Para eso el parte necesita contar las renovaciones previas (`TrabajadorDelParte` hoy solo trae la última fecha) y el tipo de contrato (`tipoDeContrato` ya existe en `desvinculacion.ts`).
5. Coherencia con el examen: los "tres anexos de prórroga" del commit del parte deben revisarse con este criterio.

## 4. Para el abogado

1. Confirmar J1 a J7.
2. Confirmar el criterio de prórroga de la sección 3.B, en especial que el "contrato vencido" no se arregla con anexo.
3. Necesidades de la empresa en un contrato a plazo fijo o por obra: la ley no lo prohíbe, pero el término anticipado puede generar indemnización por el tiempo que faltaba (criterio jurisprudencial, no verificado aquí). ¿Se agrega como riesgo?

## Relacionado

- [[02-contrato-y-termino]]
- [[2026-12-19-auditoria-de-fichas]]
- [[cambios-propuestos]]
- [[00-indice]]
