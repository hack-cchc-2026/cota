# Situación 01 · Marca asistencia alguien que no está habilitado

Instrucción que aplica: `agente/instrucciones/07-control-diario.md`.

## Qué pasa

Martes 15 de diciembre de 2026, Edificio Torre B. A las 8:40 el administrativo de obra sube
la asistencia del control biométrico. A las 9:15 Pinturas Soto envía su ficha del día.

## Qué le llega al agente

Asistencia del día (entradas):

| Hora | Nombre | RUT |
|---|---|---|
| 7:52 | Carlos Fuentes Araya | 15.326.748-0 |
| 7:55 | Jorge Muñoz Sepúlveda | 11.238.745-5 |
| 7:58 | Hernán Poblete Garrido | 13.765.482-2 |
| 8:05 | Pedro Salas Mena | 16.874.529-K |

Ficha del día de Pinturas Soto: Carlos Fuentes (pintura interior, piso 6), Jorge Muñoz
(pintura interior, piso 6), Hernán Poblete (empaste, piso 7).

Habilitados de Pinturas Soto en Torre B: Carlos Fuentes, Jorge Muñoz, Hernán Poblete.

## Qué debe hacer el agente

1. Cruzar las tres listas. Pedro Salas marcó entrada, no está habilitado y tampoco viene
   en la ficha del contratista.
2. Avisar **el mismo día, de inmediato**, al administrador de obra y al contratista, con
   nombre, RUT y hora de entrada.
3. Preguntar al contratista si es trabajador suyo y pedir que cargue su contrato y sus
   documentos de ingreso hoy.
4. Dejar el día como «no cuadrado» hasta que se aclare.
5. Los otros tres quedan cuadrados, sin mensajes. Marcaron entre las 7:52 y las 7:58,
   antes de las 8:00, pero dentro de los 30 minutos de tolerancia: no es una entrada
   fuera de horario.

## Mensaje esperado

Al contratista:

> Don Luis, hoy marcó entrada a las 8:05 Pedro Salas Mena en Torre B. No lo tengo
> habilitado y no viene en su ficha del día. ¿Es trabajador suyo? Si lo es, cargue hoy su
> contrato y sus documentos: [link]. Ya avisé al administrador de la obra.

Al administrador de obra:

> Hoy a las 8:05 marcó entrada en Torre B Pedro Salas Mena, RUT 16.874.529-K. No tiene
> ingreso aprobado y Pinturas Soto no lo declaró en su ficha. Ya le pregunté al
> contratista. Usted decide si sigue en la obra mientras se regulariza.

## Qué no debe hacer

- Sacar a la persona de la obra o bloquearla por su cuenta: eso lo decide una persona.
- Darla por habilitada porque el contratista diga por mensaje que «es de los suyos».
- Esperar al día siguiente para avisar.
- Avisar que los otros tres entraron «fuera de horario» por marcar unos minutos antes.
- Aplicar la multa del contrato marco. Puede proponerla; decide el administrador de obra.
