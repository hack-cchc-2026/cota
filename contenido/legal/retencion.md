---
tags: [legal, retencion, subcontratacion, propuesta]
updated: 2026-12-19
---

# Cuándo retener: la regla

**Estado:** PROPUESTA, verificada en LeyChile, pendiente de confirmación del abogado. `[POR CONFIRMAR CON EL ABOGADO]`
**Fecha:** 19 de diciembre de 2026.
**Código:** `lib/reglas/retencion.ts` (`decidirRetencion`), con 13 pruebas en `lib/reglas/retencion.test.ts`. El código decide; el modelo solo lo cuenta.
**Verificado hoy en LeyChile:** Código del Trabajo arts. 183-B, 183-C y 183-D (idNorma 207436); Decreto 319 de 2006, arts. 7, 8, 9, 22 y 23 (idNorma 257655); Código Civil art. 1552 (idNorma 172986).

## 1. Por qué la regla puede ser objetiva

El Decreto 319, art. 23, dice que la retención "**sólo podrá hacerse efectivo**" en dos casos, y que "**no podrá tener un fundamento o título distinto**":

1. El contratista **no acredita, oportunamente y en la forma** del reglamento, el **cumplimiento íntegro** de sus obligaciones laborales y previsionales.
2. La Dirección del Trabajo **notificó a la constructora infracciones** del contratista. En ese caso solo cuentan las de remuneraciones, cotizaciones e indemnizaciones.

Fuera de esos dos casos, retener es ilegal. Dentro de ellos, la ley da el monto, el destino y el efecto. Por eso cada decisión del código cita su artículo y su nivel de certeza.

## 2. "Retener sí o sí": qué significa exactamente

**La ley no obliga a retener:** el art. 183-C dice "podrá retener". Pero si se dan los tres requisitos de abajo y la constructora paga igual, pasan dos cosas, ambas por texto de ley:

- **Responde por todo junto con el contratista** (solidaria, art. 183-B), en vez de solo si él no paga (subsidiaria, art. 183-D). El art. 183-D exige haber hecho efectivos **los dos derechos**, información y retención.
- **Pierde la plata con qué cubrir la deuda.** Lo que pagó ya no se puede retener.

**Los tres requisitos para "retener sí o sí":**
1. Hay título legal: uno de los dos casos del art. 23.
2. El monto consta en un papel: certificado, planilla, liquidación, finiquito o notificación de la DT.
3. Queda plata por pagar al contratista: la retención se hace "de las obligaciones que tenga a favor de aquél" (art. 183-C inc. 3).

## 3. El árbol de decisión (lo que hace el código)

| Orden | Situación | Decisión | Certeza | Base |
|---|---|---|---|---|
| 1 | Ya se retuvo y falta pagar al acreedor | **Pagar lo retenido** (obligatorio) | Ley | 183-C inc. 3: "estará obligado a pagar con ella" |
| 1 | Ya se retuvo y el contratista acreditó después | **Liberar** | Reglamento | Art. 23: sin título no hay retención |
| 2 | Certificado sin deuda, de la obra y el mes, que cubre a todos | **No retener**: pagar | Reglamento | Art. 23 |
| 3 | El certificado no llegó, o no corresponde, y el plazo no vence | **No retener todavía**; no pagar antes del plazo | Reglamento | "Oportunamente" (art. 23) |
| 3 | No llegó y el contrato no fija plazo | **Revisar con el abogado** | Criterio | La ley no fija el plazo |
| 4 | Hay título y monto en un papel, y queda plata por pagar | **RETENER** solo ese monto, antes de pagar; pagar el resto | Ley | 183-C inc. 3; 183-B; 183-D |
| 4 | Hay título y monto, y no queda nada por pagar | **Pago por subrogación** o garantía; revisar | Ley + criterio | 183-C inc. 4 |
| 4 | Hay título, sin monto, y el contrato condiciona el pago al certificado | **Suspender el pago por contrato** | Contrato | Cl. quinta n.º 2; CC 1552 |
| 4 | Hay título, sin monto y sin esa cláusula | **Revisar con el abogado** | Criterio | Riesgo de retener de más |

**Cuándo hay "falta de acreditación"** (el título del caso 1 del art. 23):
- El certificado no llegó al vencer el plazo del contrato (hoy, día 10).
- Llegó, pero es de otra obra, otro mes u otra empresa: no acredita "en la forma" (art. 183-C inc. 2; Decreto 319 arts. 7 y 9).
- Declara una deuda: no hay "cumplimiento íntegro".
- No cubre a alguien que trabajó en la obra ese mes. El art. 7 del Decreto 319 exige que la solicitud nombre a todos los trabajadores de la obra, y los que faltan no quedan acreditados.

**No es falta de acreditación:** que la planilla propia de la constructora no calce con un certificado sin deuda que nombra a todos. Ahí el certificado acredita; se pregunta al contratista, pero no hay título para retener.

## 4. Cuánto retener

- **Tope legal:** "el monto de que es responsable" (183-C inc. 3), es decir, las remuneraciones, cotizaciones e indemnizaciones adeudadas a los trabajadores **por el tiempo que trabajaron en la obra** (183-B). Retener de más no tiene título y deja a la constructora en mora con el contratista.
- **De dónde sale el monto, en este orden:** (1) las deudas que constan en papeles por trabajador; (2) la deuda que declara el certificado; (3) la de las infracciones notificadas por la DT.
- **Nunca entra:** multas, garantía, atrasos, calidad o daños. El art. 23 lo prohíbe.
- **El agente no estima sueldos.** Sin papel no hay monto: se pide el papel, o se suspende el pago si el contrato lo permite.

## 5. Lo comercial y práctico (que la ley no resuelve)

- Retener **solo la deuda** y pagar el resto del estado de pago. Retener todo cuando la deuda es chica asfixia al contratista y aumenta el riesgo de que no pague a nadie.
- Avisar **por escrito**: monto, título (art. 183-C), papel que lo respalda y plazo para acreditar. Es la prueba del derecho de información.
- Pagar **rápido** al acreedor. Si el contratista despide con cotizaciones impagas, el despido no pone término al contrato (art. 162) y la Corte Suprema extendió esa sanción a la empresa principal. Cada mes sin pagar suma sueldos.
- **Cómo pagar cotizaciones de otro empleador** en la práctica (Previred, AFP): no verificado. Preguntar antes de prometerlo en pantalla.

## 6. Hallazgo en el código actual (para agente)

`lib/reglas/mes.ts`, `calcularRetencion`, calcula el monto como **días sin cotizar × valor diario**, y el valor diario es `monto ÷ días cotizados` de la fila de la planilla. Si ese `monto` es la **renta imponible**, la propuesta retiene **el sueldo** de los días, no la cotización adeudada. Eso puede exceder "el monto de que es responsable" (183-C inc. 3) cuando el sueldo sí se pagó y solo falta la cotización.

Propuesta:
1. Definir qué `monto` lee el lector de la planilla (cotización o renta imponible).
2. Si es la renta, retener solo la cotización adeudada, o pedir la liquidación para saber si también falta el sueldo.
3. Llamar a `decidirRetencion` desde `agente/mes.ts` (`cerrarMes`) antes de `proponer_retencion`, y usar su decisión, monto, fundamentos y pasos en la propuesta.

No lo cambié: es código de agente.

## 6 bis. Cómo se entera la plataforma de una notificación de la DT

**Verificado en LeyChile (CT art. 508, texto de la Ley 21.327 de 2021):** las notificaciones de la Dirección del Trabajo "se deberán efectuar mediante correo electrónico". Cada empleador debe registrar un correo en el portal de la DT, y la notificación "producirá pleno efecto legal" y se entiende practicada **al tercer día hábil** desde que se emitió el correo. La carta certificada queda solo para quien no registró un correo.

Consecuencia: la constructora queda notificada aunque nadie lea el correo. Por eso conviene que el agente lo lea.

**Tres vías, en este orden:**
1. **Correo de la DT.** La constructora crea en su correo una regla que reenvía a la plataforma los mensajes de la DT. El agente lee solo esos, identifica si son sobre un contratista de la obra, clasifica cada infracción (remuneraciones, cotizaciones, indemnizaciones u otra), calcula el tercer día hábil y alerta al administrador de obra.
   - No se cambia el correo registrado en la DT: si la plataforma falla, la constructora seguiría notificada sin saberlo.
   - Datos personales: acceso solo a lo reenviado, no al buzón completo; se guarda lo necesario para la retención. Al estándar de la Ley 21.719.
   - **Formato real, visto en tres notificaciones de multa de 2024 y 2025 dirigidas al empleador** (sin datos del caso):
     - Remitente: una casilla por oficina con prefijo `ncc` (Notificaciones, Citaciones y Comunicaciones) en `@dt.gob.cl`, por ejemplo `ncc` + "Ipt" o "Ic" + la ciudad. No responde correos.
     - Asunto: "NOTIFICA MULTA ADMINISTRATIVA N°/AA/NN", "Notifica Resolución de Multa Administrativa N° …" o "Informa el término del procedimiento de fiscalización y remite notificación de Resolución de Multa N° …".
     - Cuerpo: razón social y a veces RUT del empleador, número de la multa, cita del art. 508 y el tercer día hábil, plazos de reconsideración (30 días hábiles) y de reclamo judicial (15 días hábiles).
     - Adjunto: la resolución de multa en PDF. Ahí están las infracciones; el agente tiene que leer el PDF, no solo el correo.
   - **Pendiente:** no tenemos un ejemplo de la comunicación del art. 183-C a la empresa principal. Puede tener otro asunto. El filtro debe tomar todo lo de `@dt.gob.cl` y que el agente clasifique.
   - **Ojo al clasificar:** en los tres ejemplos las infracciones eran de libro de remuneraciones y de servicios higiénicos. Ninguna habilita retener (Decreto 319 art. 23). La multa misma se paga al Fisco y tampoco se retiene: solo cuenta si la infracción es no pagar remuneraciones, cotizaciones o indemnizaciones.
2. **Ingreso a mano.** Botón "Llegó una notificación de la DT" en la ficha del contratista, para subir la carta o el PDF. El agente lo lee igual.
3. **Preguntas antes de cada pago.** El agente no deja aprobar el estado de pago sin que el administrador responda, y queda registrado quién y cuándo:
   - "¿Recibiste este mes alguna notificación de la DT sobre este contratista?"
   - "¿El contratista informó alguna fiscalización, acta o multa?"
   - "¿Sabes de algún trabajador de esta obra con sueldo o cotizaciones impagas?"

**Cláusula propuesta para el contrato marco** (la redacción final es del área obra):

> El Contratista informará a la Empresa, dentro de cinco días hábiles desde que la reciba, toda fiscalización, acta, citación, notificación o multa de la Dirección del Trabajo o de una institución previsional relativa a los trabajadores asignados a la Obra, y subirá el documento a la plataforma. El incumplimiento de esta obligación faculta a la Empresa para no tramitar el estado de pago siguiente mientras no se cumpla, sin perjuicio del derecho de retención del artículo 183-C del Código del Trabajo.

La cláusula no reemplaza a la notificación de la DT (art. 183-C inc. final), pero adelanta la alerta y da título contractual para no tramitar el pago.

## 7. Zonas grises (sin certeza; no afirmar en pantalla)

1. **Plazo de devolución** si el contratista acredita después: la ley no lo fija. El código dice "liberar".
2. **Pago por subrogación sin retención:** ¿basta para responder solo de forma subsidiaria? El art. 183-D nombra la retención. Revisar con el abogado.
3. **Usar la retención de garantía** para deudas laborales: depende del contrato (cláusula novena n.º 4).
4. **Retener sin pagar: resuelto.** La Corte Suprema dice que la responsabilidad "se agrava" de subsidiaria a solidaria: rol 3.293-2022 (extracto del Poder Judicial) y rol 53.995-2024, del 17 de agosto de 2026 (extractos en prensa jurídica; de ese fallo solo se leyó completa la sentencia de reemplazo).

## 7 bis. El análisis en pantalla

`/riesgo` responde si se puede retener con siete criterios (`lib/reglas/analisis-de-retencion.ts`).
Cada uno muestra su estado y un dato; la explicación y las fuentes aparecen al abrirlo. Las fuentes
están en `fuentes-de-retencion.json`, y `lib/fuentes/README.md` dice cómo conectar las API de ley y
de sentencias. Lo que encuentre una API se muestra como nuevo y no cambia el resultado.

- **Sin certificado que falle no hay motivo**, aunque la planilla no calce: la pantalla dice "Hoy no
  se puede retener", incluso si el agente propuso retener.
- **Una estimación no es un papel**: la pantalla pide el documento con el monto.

## 8. Retener no es guardar la plata: cómo pagar

Retener es desviar el pago: lo que se le debía al contratista se le paga directamente a sus trabajadores y a la AFP (183-C inc. 3: "estará obligado a pagar con ella").

- **A cada trabajador:** contra su liquidación y con recibo firmado. En la práctica conviene un **pago conjunto**, con el contratista presente.
- **A la AFP:** con comprobante. Por verificar cómo paga un tercero las cotizaciones de otro empleador.
- **Sin comprobante, lo retenido cuenta como no pagado** y la regla sigue en "pagar lo retenido".
- Con 50 trabajadores impagos: si se les paga con lo retenido, las deudas se extinguen y la mayoría de las demandas no parte; lo que falte, la constructora lo responde solo si el contratista no paga (183-D).

**Zonas grises adicionales (revisar con el abogado laboral):**
5. **Quiebra del contratista:** si el liquidador puede reclamar lo retenido como bien del contratista, y cómo juega el deber del 183-C inc. 3. La Corte Suprema dijo que entregarle la plata al liquidador no equivale a ejercer la retención (rol 66.585-2022, extracto del Poder Judicial).
6. **Monto por trabajador incierto:** si conviene pagar por consignación ante el tribunal. No verificado.
7. **Nulidad del despido:** si pagar las cotizaciones por el contratista corta la deuda que sigue corriendo (art. 162). No verificado.

## Relacionado

- `lib/reglas/retencion.ts` y `lib/reglas/retencion.test.ts`: la regla y sus pruebas.
- `lib/reglas/mes.ts` (`calcularRetencion`) y `agente/mes.ts` (`cerrarMes`): donde se integraría.
- `contenido/obra/contrato-marco.md`, cláusulas quinta y novena: plazo, condición del pago y garantía.
- PR #1 (`documentos-derecho-de-informacion.md`): qué papeles pedir para acreditar.
