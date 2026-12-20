---
tags: [legal, revision, correcciones, propuesta]
updated: 2026-12-19
---

# Correcciones legales aplicadas al código y lo que queda por revisar

**Estado:** PROPUESTA. Todo `[POR CONFIRMAR CON EL ABOGADO]`. Rama `legal/correcciones`, con PR para que cada dueño revise lo de su área antes de integrar.
**Fecha:** 19 de diciembre de 2026.
**Verificación:** Código del Trabajo arts. 159, 161, 162, 163 y 183-C leídos hoy en LeyChile. Lo demás viene de las fichas y de la auditoría del 2026-12-19, que manda ([[2026-12-19-auditoria-de-fichas]]); el origen de cada cambio está en [[cambios-propuestos]].
**Pruebas:** `pnpm type-check` sin errores y `pnpm test` 158 de 158 (siete pruebas nuevas). **No se corrió `pnpm examen` ni `pnpm test:base`**: no hay base de datos en esta máquina. Debe correrlos alguien con Docker antes de integrar.

## 1. Aplicado

### Agente (dueño: agente)
| Cambio | Regla | Archivo |
|---|---|---|
| No se propone anexo de prórroga si sería la segunda renovación, si el plazo fijo pasaría de un año o si el contrato es por obra. El caso queda sin borrador, sin mensaje al trabajador y con "resolver antes" | CT art. 159 n.º 4 y 5 | `lib/reglas/parte.ts`, `agente/situaciones.ts`, `agente/sistema-casos.ts` |
| Contrato vencido en obra: ya no sugiere "Anexo de prórroga"; sugiere revisar con el abogado | CT art. 159 n.º 4 (seguir trabajando después del vencimiento lo vuelve indefinido) | `lib/reglas/dia.ts` |
| Desvinculación: la licencia médica frena solo con necesidades de la empresa; en otras causales queda como riesgo | CT art. 161 inc. final | `lib/reglas/desvinculacion.ts` |
| Desvinculación: las cotizaciones pendientes no frenan un mutuo acuerdo | CT art. 162 inc. 5 | `lib/reglas/desvinculacion.ts` |
| Reglas de desvinculación: plazo de 30 días con necesidades de la empresa, monto en la carta, finiquito electrónico y reserva de derechos, indemnización de obra, plazo del finiquito, convalidación | CT arts. 162 y 163 | `contenido/legal/desvinculacion.json` |
| Mensaje de menor de 18 (no "edad mínima": la edad mínima para trabajar es 15) | CT art. 13; Decreto 1 de 2021 | `lib/reglas/fijas.ts` |
| Mensaje de sueldo bajo el mínimo: proporcional solo con 30 horas o menos | Ley 21.830 | `lib/reglas/fijas.ts` |
| "No hay un contrato escrito y legible" (no decir que no existe) | CT art. 9 | `lib/reglas/fijas.ts` |
| Comentarios de sueldo mínimo (dos montos, reajuste con decreto) y jornada por fecha (40 horas desde 2028-04-26) | Ley 21.830; Ley 21.561 | `lib/reglas/fijas.ts`, `jornada.ts`, `legajo.ts` |
| El lector no extrae cuotas sindicales, alimentos ni préstamos | Minimización (Ley 19.628) | `agente/lector.ts` |

### Plataforma (dueño: plataforma)
| Cambio | Archivo |
|---|---|
| "Todo en regla" pasa a "sus documentos revisados y sin observaciones" (la plataforma no certifica cumplimiento) | `app/_ui/consecuencia.ts`, `Tablero.tsx`, `InicioDeObra.tsx`, `app/casos/ejemplos.ts`, `lib/dia/puerta.ts` |
| "Queda registrada" y "te queda la constancia" pasan a "se anota quién, cuándo y por qué" (la bitácora todavía se puede modificar) | `app/contratista/ficha/page.tsx`, `app/propuestas/page.tsx`, `app/trabajador/dias/page.tsx` |
| Consentimientos: sin "vale lo mismo", sin "solo lo que necesita", sin "pedir que se corrija" (derecho de la ley de 2027); con firma electrónica simple, correo personal, firma simulada en la demo, proveedor externo y quién decide el ingreso. Cambia `VERSION_DE_TEXTOS` | `lib/carpeta/textos.ts` |
| `CLAUDE.md`: "cada parte queda protegida" pasa a "las partes ven el mismo registro" | `CLAUDE.md` |

### Obra (dueño: obra)
| Cambio | Archivo |
|---|---|
| Cotizaciones del despido: hasta el último día del mes anterior, y no rige para renuncia ni mutuo acuerdo | `agente/instrucciones/09`, `10` |
| Retención: solo lo adeudado y para pagar al acreedor; no por falta de la carta | `08`, `09`, `10`, `11` |
| Horas extra: existen sin pacto escrito si el empleador las conocía | `04` |
| Accidente: la DIAT sola no justifica la ausencia; hace falta la orden de reposo | `09`, `contenido/obra/situaciones/04-accidente.md` |
| Menor de 18 y no estimar la edad por el RUN | `00`, `04` |
| Se quita el art. 507 como sustento | `00`, `09` |
| Contrato vencido: no proponer prórroga, derivar al abogado | `07` |

## 2. Para revisar antes de integrar

1. **Cada dueño revisa lo de su área en el PR.** Los textos de pantalla cambian lo que dice la demo.
2. **Correr `pnpm examen` y `pnpm test:base`.** Los casos del examen no deberían cambiar: la prórroga del examen es la primera renovación de un plazo fijo dentro del año (sigue proponiendo anexo).
3. **Prórroga, cómo se cuentan las renovaciones:** se cuenta cada anexo con fecha de término. Un anexo de traslado que repita la fecha de término contaría como renovación (falso positivo, que frena de más y deriva al abogado; no daña).
4. **Contrato por obra:** se reconoce por el texto del plazo ("obra" o "faena"). Si el contrato no lo dice, se trata como plazo fijo.
5. **Tope de dos años** para gerentes, profesionales y técnicos (art. 159 n.º 4): no se revisa; con ellos el código frena de más.
6. **Consentimiento:** cambia la versión del texto, así que las aceptaciones anteriores quedan con la versión vieja. Confirmar que eso es lo esperado.

## 3. No aplicado: requiere decisión del abogado o del producto

| Tema | Por qué no | Dónde está |
|---|---|---|
| Sueldo bajo el mínimo y otra obra sin anexo: "no apto" u "observado" | Decisión del abogado; cambia el examen | índice, decisión 2 |
| Contrato marco: cláusulas quinta n.º 6, novena n.º 4 y undécima (retención, garantía, multas) | Tiene montos y datos por definir ([●]) y el examen lee el marco | `cambios-propuestos.md` OB-A1 y OB-A2 |
| Qué documentos ve la constructora (resultado en vez del documento) | Cambio grande de permisos y pantallas; decisión de producto | `comparativa-informacion-retencion.md`, PL-B4 |
| Dejar de pedir cuenta bancaria, AFP y salud | Cambia `prisma/schema.prisma` y requiere migración | PL-B5 |
| Bitácora de solo inserción en Postgres | Rompe pruebas y siembra si se aplica en desarrollo | `prisma/proteger-bitacora.sql` |
| Colación imputable o no, máximo 10 horas por día | Puede mover veredictos de jornada | AG-B2 |
| Examen de altura (caso 13) | Base legal no verificada | auditoría |
| Plazo de conservación, roles de datos, art. 25 | Decisiones del abogado | `09-datos-personales-estandar-2027.md` |

## Relacionado

- [[2026-12-19-desvinculacion-y-prorroga]]
- [[cambios-propuestos]]
- [[00-indice]]
- [[2026-12-19-auditoria-de-fichas]]
