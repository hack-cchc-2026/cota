---
tags: [legal, objetivo, alineacion]
updated: 2026-12-19
---

# Lo legal, alineado con el objetivo del mandante

**Estado:** PROPUESTA del área legal, 19 de diciembre de 2026. `[POR CONFIRMAR CON EL ABOGADO]`
**Base:** documento "Agente de cumplimiento de subcontratistas: objetivo del proyecto desde el punto de vista del mandante" (documento de trabajo del equipo, que deja los puntos legales a revisión del abogado). Normas verificadas hoy en LeyChile: Código del Trabajo arts. 183-B, 183-C, 183-D, 183-E y 508; Decreto 319 de 2006, arts. 7, 8, 9, 22 y 23.

## 1. Tres ajustes de texto al objetivo (para no prometer lo que la ley no da)

| Dice hoy | Problema legal | Propuesta |
|---|---|---|
| "que el mandante **no responda** por indemnizaciones, cotizaciones impagas ni despidos mal hechos" | Aunque ejerza la información y la retención, el mandante **sigue respondiendo**, pero solo si el contratista no paga (subsidiaria, art. 183-D). Lo que cambia es que deja de responder por todo junto con él (solidaria, art. 183-B) y que tiene la plata retenida para pagar. | "que el mandante **no responda por todo** junto con su contratista, y que **tenga con qué pagar** si este falla, porque el agente detecta a tiempo los incumplimientos y recomienda retener cuando la ley lo permite." |
| "que **ningún estado de pago** se curse sin el F30-1 y las cotizaciones al día" | La retención legal es solo por **el monto adeudado** (183-C inc. 3). Retener todo el estado de pago sin una cláusula que lo permita deja al mandante en mora con el contratista. | "que ningún estado de pago se curse **completo** sin el F30-1: si falta o muestra deuda, se retiene lo adeudado y se paga el resto, o se suspende el pago **si el contrato marco lo permite** (cláusula quinta n.º 2)." |
| Frase de venta: "para que usted **no pague** por los errores de otros" | Promete un resultado que la ley no asegura: la responsabilidad subsidiaria sigue existiendo. | "Usted responde por los trabajadores de sus subcontratistas. Nuestro agente revisa que estén en regla y le dice cuándo retener, para que, si su contratista falla, **usted tenga con qué pagar y no responda por todo**." |

**Seguridad** (objetivo general): el deber de proteger la vida y salud de todos los trabajadores de la obra es **directo** del mandante (art. 183-E), no subsidiario. La retención no lo cubre: el agente ayuda con registros y avisos, pero el mandante responde por sus propias medidas.

## 2. Cada objetivo específico, con lo que ya hicimos

| Objetivo | Qué aporta lo legal | Dónde está |
|---|---|---|
| 1. Reducir el riesgo legal | Cuándo retener, cuánto, pagar al trabajador o a la AFP, liberar. Prórroga y desvinculación sin errores (contrato que se vuelve indefinido, licencia, aviso, finiquito). | `lib/reglas/retencion.ts`, `contenido/legal/retencion.md` (PR #3); `desvinculacion.json` y `lib/reglas/parte.ts` (PR #1 y #2) |
| 2. Pagar solo lo que está en regla | La regla devuelve la decisión antes de cada pago: retener, suspender por contrato, pagar o revisar. Tres preguntas obligatorias antes de aprobar el pago. | `retencion.md`, secciones 3 y 6 bis |
| 3. Ahorrar horas | Lista de documentos en tres niveles: el agente pide primero los imprescindibles y solo ante una diferencia pide el resto. | `documentos-derecho-de-informacion.md` (PR #1) |
| 4. Control en una vista | El **semáforo por contratista** ya existe en `lib/semaforo/` (plataforma). Revisé sus fundamentos: retención vigente = pagar lo retenido; F30-1 vencido = retener o no tramitar (cl. 5.2); contrato vencido = se vuelve indefinido (art. 159 n.º 4); examen vencido = deber directo de seguridad (art. 183-E). Falta la alerta por correo de la DT. | `lib/semaforo/reglas.ts` (PR #3) |
| 5. Preparado ante una fiscalización | Registro de cada retención con su artículo, monto, comprobante de pago al acreedor, respuestas antes del pago (quién y cuándo) y notificaciones de la DT. | `retencion.md`, secciones 5 y 6 bis |

## 3. Lo que esto cambia en el producto

- **Semáforo:** un solo semáforo, el de `lib/semaforo/`. Propuesta: que su regla de retención vigente distinga lo retenido **pagado con comprobante** de lo retenido sin pagar (hoy `Medidas` no lo distingue).
- **Cierre de mes:** antes de aprobar, las 3 preguntas y la decisión con su fundamento.
- **Correo de la DT:** el agente lee lo que la constructora reenvía (art. 508: la DT notifica por correo y se entiende notificada al tercer día hábil) y alerta.
- **Contrato marco:** la cláusula de aviso del contratista y la cláusula quinta n.º 2 son las que dan título para suspender el pago completo.
- **Textos:** "en regla" y "al día" solo cuando hay certificado; si no, "sin observaciones" o "pendiente".

## 4. Por confirmar

1. Los tres textos propuestos en la sección 1.
2. Que el monto a retener salga solo de papeles, nunca de estimaciones.
3. El cálculo actual de `calcularRetencion` (`lib/reglas/mes.ts`), que puede retener el sueldo en vez de la cotización.
4. Un ejemplo real de la comunicación de la DT a la empresa principal (art. 183-C inc. final).
