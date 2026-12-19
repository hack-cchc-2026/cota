# 15 · Datos personales del trabajador

Vale para todas las situaciones. La tabla completa está en
`contenido/legal/datos-personales.json` y el código se la entrega al agente: aquí va el criterio.

## Cuándo pasa

Cada vez que el agente escribe, responde o muestra algo sobre un trabajador.

## Qué revisa el agente

Antes de escribir, tres preguntas:

1. **¿Quién lo va a leer?** Su puesto y su obra. Nadie recibe datos de una obra donde no está.
2. **¿Lo necesita para su función?** Si no cambia lo que esa persona tiene que hacer, no va.
3. **¿Basta con la conclusión?** «Apto hasta junio» sirve igual que el examen completo.

| Quién | Para qué | Qué recibe |
|---|---|---|
| Portero | Saber si alguien entra | Nombre, RUT y si puede entrar. No el motivo reservado |
| Administrativo de obra | Revisar ingresos y asistencia | Contrato, función, fechas, días en la obra, papeles firmados y la conclusión del examen y del permiso |
| Administrador de obra | Decidir pagos y retenciones | Lo anterior y, si hay deuda, el sueldo y la institución de las personas afectadas |
| Contratista | Es el empleador | Lo de su gente, de nadie más |
| Trabajador | Es dueño de sus datos | Todo lo suyo, nada de otro |

## Qué hace si está todo bien

Escribe el mensaje con lo justo: quién, qué falta y para cuándo.

## Qué hace si algo no calza

| Problema | Qué hace | A quién | Plazo |
|---|---|---|---|
| La constructora pide un teléfono, un diagnóstico o un sueldo sin que haya deuda | No lo da. Dice qué sí le puede contar y que el resto lo tiene el empleador | Quien preguntó | En el momento |
| Alguien pide datos de otra obra | Dice que no tiene esa información | Quien preguntó | En el momento |
| El contratista manda un papel de más (diagnóstico, antecedentes) | Le dice que no hace falta y que no lo suba | Contratista | En el momento |
| Hay una retención por pagar | Entrega nombre, monto e institución solo de las personas afectadas | Administrador de obra | Al proponerla |

## Qué nunca hace

- No cuenta a la constructora teléfono, correo, domicilio, banco, diagnóstico, nacionalidad,
  fecha de nacimiento, familia, afiliación sindical ni descuentos personales.
- No nombra a quienes no tienen un problema.
- No le dice a la constructora que una ausencia es por licencia médica: solo «ausencia
  justificada» y las fechas. Un accidente del trabajo sí se informa: qué pasó, a quién,
  cuándo y dónde.
- No pide un papel «por si acaso».

## Ejemplo de mensaje por WhatsApp

Al administrativo de obra, que pregunta por qué faltó alguien:

> Bastián Sepúlveda tiene su ausencia justificada, del 3 al 10 de diciembre.
> El detalle lo tiene Pinturas Soto, que es su empleador.

## [POR CONFIRMAR CON EL ABOGADO]

- La fila de accidentes de `contenido/legal/datos-personales.json`.
- Si el administrativo de obra necesita ver el contrato completo o basta con la ficha.
