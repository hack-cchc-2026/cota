---
tags: [legal, datos-personales, permisos, propuesta]
updated: 2026-12-19
---

# Qué datos del trabajador recibe cada persona

**Estado:** PROPUESTA, verificada en LeyChile, pendiente de confirmación del abogado. `[POR CONFIRMAR CON EL ABOGADO]`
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
| Examen de altura, permiso de trabajo, edad, licencia | No | Solo la conclusión | Solo la conclusión | Sí |
| Sueldo, monto adeudado, AFP o salud | No | No | Solo de los afectados por una deuda | Sí |
| Contacto, banco, diagnóstico, nacionalidad, familia, sindicato | No | No | No | Lo que necesite como empleador |
| Antecedentes penales | No | No | No | No se piden |

El trabajador ve todo lo suyo y nada de otra persona.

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
5. **El candado busca señales conocidas** (correo, teléfono, AFP, diagnóstico). No reemplaza la revisión: puede no ver un dato escrito de otra forma. La mediación y los mensajes tienen la instrucción, pero no el candado.

## 6. Para confirmar

1. La tabla, dato por dato.
2. Si de una licencia la constructora recibe solo las fechas, o también el folio.
3. Si las planillas las ve solo el administrador de obra.
4. Si la constructora puede exigir el examen de altura completo en algún caso.
