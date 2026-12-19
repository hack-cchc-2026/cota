---
tags: [legal, datos-personales, permisos, propuesta]
updated: 2026-12-19
---

# Qué datos del trabajador recibe cada persona

**Estado:** tabla confirmada por el abogado el 2026-12-19, por ahora: se amplía si la práctica muestra que falta algo. La fila de accidentes es nueva y sigue `[POR CONFIRMAR CON EL ABOGADO]`.
**Tabla que usa el código:** `contenido/legal/datos-personales.json`. Se corrige ahí, sin tocar código.

## 1. La regla

La constructora no es el empleador. Recibe solo lo necesario para tres fines: comprobar que el contratista cumplió, proteger a la gente en su obra y, si hay deuda, pagarla. Dentro de la constructora, cada persona ve solo las obras donde está puesta y lo de su función.

## 2. Respaldo

| Qué dice | Norma | Rige |
|---|---|---|
| La empresa principal puede conocer "el monto y estado de cumplimiento" de las obligaciones laborales y previsionales. Es información sobre el cumplimiento, no sobre la vida del trabajador | Código del Trabajo art. 183-C | Hoy |
| El empleador "deberá mantener reserva de toda la información y datos privados del trabajador" | Código del Trabajo art. 154 ter | Hoy |
| Los datos se usan "sólo para los fines para los cuales hubieren sido recolectados" | Ley 19.628 art. 9 | Hoy |
| Los datos sensibles, como la salud, no se tratan sin ley, consentimiento o un beneficio de salud | Ley 19.628 arts. 2 g) y 10 | Hoy |
| Solo datos "necesarios, adecuados y pertinentes" para el fin | Ley 19.628, texto nuevo, art. 3 c) | Desde el 15 de octubre de 2027 |
| Por defecto, solo los datos "estrictamente necesarios", considerando también "su accesibilidad" | Ley 19.628, texto nuevo, art. 14 quáter | Desde el 15 de octubre de 2027 |

Los dos últimos son estándar de diseño: en pantalla no se presentan como obligación vigente.

## 3. Quién ve qué

| Dato | Portero | Administrativo | Administrador | Contratista (lo de su gente) |
|---|---|---|---|---|
| Nombre, RUT y contratista | Sí | Sí | Sí | Sí |
| Función, jornada, fechas del contrato, días en la obra | No | Sí | Sí | Sí |
| EPP, derecho a saber, reglamento | No | Sí | Sí | Sí |
| Sueldos y cotizaciones del mes | No | Pagado o no | Pagado o no | Sí |
| Examen de altura, permiso de trabajo, edad | No | Solo la conclusión | Solo la conclusión | Sí |
| Licencia médica | No | "Ausencia justificada" y las fechas | "Ausencia justificada" y las fechas | Folio y fechas, sin diagnóstico |
| Accidente del trabajo o enfermedad profesional | No | Qué pasó, a quién, cuándo y dónde | Qué pasó, a quién, cuándo y dónde | Sí |
| Sueldo, monto adeudado, AFP o salud | No | No | Solo de los afectados por una deuda | Sí |
| Contacto, banco, diagnóstico, nacionalidad, familia, sindicato | No | No | No | Lo que necesite como empleador |
| Antecedentes penales | No | No | No | No se piden |

El trabajador ve todo lo suyo y nada de otra persona.

### Licencia médica: por qué bastan las fechas

Se revisó si alguna norma obliga a la constructora a saber más. No se encontró ninguna.

- **La licencia se tramita entre el trabajador, quien la certifica, el empleador y la entidad de salud** (Decreto 3 de 1984, arts. 5, 11 y 13). La empresa principal no participa. Controlar el reposo también es tarea del empleador (art. 51).
- **El derecho de información trata del pago.** El certificado revisa remuneraciones, cotizaciones e indemnizaciones (Decreto 319, art. 8). No pide licencias ni folios.
- **El solo hecho de estar con licencia es reservado.** La Dirección del Trabajo dijo que "la sola circunstancia de que esté haciendo uso de una licencia médica también está amparada por la reserva" (dictamen 2000-D1, 7 de diciembre de 2026). Ese dictamen trata de las visitas al trabajador con reposo, no de la subcontratación: aquí se aplica por analogía, porque interpreta el mismo art. 154 ter.

Por eso la constructora lee "ausencia justificada, del 3 al 10 de diciembre", sin la palabra licencia. El folio lo guarda el contratista.

**La excepción es el accidente del trabajo o la enfermedad profesional.** Ahí la constructora sí debe saber: el reglamento de la faena obliga al contratista a informarle "la ocurrencia de cualquier accidente del trabajo o el diagnóstico de cualquier enfermedad profesional" (Decreto 76 de 2006, art. 13 N° 3) y ella lleva el historial de la obra (art. 5, letra c.2). Para eso basta con qué pasó, a quién, cuándo y dónde.

## 4. Cómo se hace cumplir

1. **Instrucciones:** el agente recibe esta tabla en cada evento, en la mediación, los mensajes y las consultas.
2. **Candado en los textos:** si un aviso, caso, veredicto o propuesta para la constructora lleva un dato de más, el código lo rechaza y el agente lo reescribe.
3. **Consultas por puesto:** al preguntar por un caso, lo que no es del puesto se quita antes de llegar al modelo.
4. **Archivos:** la constructora no abre el examen, el permiso de trabajo ni los antecedentes. Las planillas las abre solo el administrador de obra.
5. **Obra:** `lib/permisos` ya limita a cada persona a las obras donde está puesta.

## 5. Lo que falta

1. **El contrato de trabajo se abre completo** y trae sueldo y domicilio. Propuesta: que la constructora vea la ficha y una copia con esos datos tapados. Hasta entonces, la tabla de arriba no se cumple del todo.
2. **El administrativo todavía ve las propuestas de retención**, con su cálculo por persona (`alcance` en `lib/permisos`).
3. **Las respuestas del agente quedan como aviso de la empresa,** no de la persona: otro puesto de la constructora puede leerlas. Falta guardar para quién es cada aviso.
4. **Una regla que escribe una persona de la constructora se guarda en todas sus obras,** también donde no está puesta (`agente/mensaje.ts`).
5. **El candado busca señales conocidas** (correo, teléfono, AFP, diagnóstico). No reemplaza la revisión: puede no ver un dato escrito de otra forma, y no bloquea la palabra licencia, que por ahora depende de la instrucción. La mediación y los mensajes tienen la instrucción, pero no el candado.

## 6. Para confirmar

Confirmado el 2026-12-19, por ahora: la tabla, que de una licencia van solo las fechas y que las planillas las abre solo el administrador de obra.

Queda:

1. La fila de accidentes del trabajo y enfermedades profesionales.
2. Que a la constructora no se le diga que la ausencia es por licencia.
3. Si la constructora puede exigir el examen de altura completo en algún caso.
