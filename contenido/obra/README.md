# contenido/obra/

Lo que hace que la demo se parezca a una obra real:

- el contrato marco inventado entre la constructora y el contratista;
- el vocabulario de faenas y sus variantes habladas;
- el libro de asistencia y la ficha diaria de ejemplo;
- los casos típicos de error en contratos.

**Área dueña:** obra.

Todos los datos son inventados.

## Qué hay

| Archivo | Qué es |
|---|---|
| `contrato-marco.md` | Contrato entre Constructora Andes y Pinturas Soto para Edificio Torre B |
| `faenas.md` | Oficios que cubren cada faena, con sus variantes |
| `asistencia-ejemplo.md` | Una hoja del libro de asistencia |
| `ficha-diaria-ejemplo.md` | La ficha del mismo día, declarada por el contratista |
| `situaciones/` | Seis situaciones de obra con la respuesta esperada del agente |

Los contratos de los trabajadores están en `examen/casos/` y el comportamiento del agente
en `agente/instrucciones/`.

## Cuidado al editar

`pnpm db:seed` lee `contrato-marco.md` y los archivos de `examen/casos/` y cita frases
textuales. Si se cambia la redacción de una cláusula del contrato marco o el formato de un
caso (las líneas `esperado:`, `Trabajador:`, la lista de papeles, «La jornada será de…»,
«sueldo base mensual de…»), hay que avisar a plataforma.

## Pendiente de otras áreas

Cosas que obra necesita y que no puede hacer sola. Cada una trae el texto para avisar.

**Agente**

> 1. `pnpm examen` todavía no corre los casos. Los 10 están en `examen/casos/` con
>    `esperado:` y `motivo:` en las dos primeras líneas. Sin el comando no sabemos cuántos
>    acierta el agente para el Control 2.
> 2. Faltan campos en `lib/tipos/`: `jornada` en el contrato del trabajador y
>    `horario_obra` en el contrato marco (cláusula octava). Sin ellos no se puede revisar
>    el caso 08.
> 3. Faltan reglas en `lib/reglas/`: sueldo base contra el mínimo legal (caso 03),
>    jornada dentro del máximo legal y jornada dentro del horario de la obra (caso 08).
> 4. La regla de fechas marca fuera de plazo dos casos que se esperan aptos: el 02
>    (contrato de 2023 con anexo de traslado: las fechas se miran en el anexo) y el 06
>    (termina después del contrato marco: apto, habilitado solo hasta el 30 de abril de 2027).
> 5. Un contrato que no nombra ninguna obra (caso 05) se espera observado; hoy la regla de
>    lugar lo deja no apto.
> 6. El caso 07 trae el error en la lista «Papeles del legajo» del archivo, no en el contrato.
> 7. La tabla de oficios para `cubreFaena` está al final de `contenido/obra/faenas.md`.

**Legal**

> 1. Confirmar el veredicto esperado de los 10 casos de `examen/casos/`.
> 2. Responder los puntos [POR CONFIRMAR CON EL ABOGADO] de `agente/instrucciones/`. Los
>    que más pesan en el examen: sueldo mínimo vigente, máximo de horas semanales, si
>    «hasta el término de la obra» vale cuando el contrato nombra la obra, y si el
>    contrato del trabajador puede durar más que el contrato marco.

**Plataforma**

> 1. El evento de «no hay asistencia» está a las 9:00 en el CLAUDE.md (sección 10.1). En
>    obra el plazo para entregar asistencia y ficha es hasta las 10:00: a las 9:00 se
>    recuerda y a las 10:00 se avisa al administrador de obra.
> 2. La tolerancia de horario es de 30 minutos antes de la entrada y 30 después de la salida.
