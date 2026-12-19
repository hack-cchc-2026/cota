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

Ya resuelto por agente: `pnpm examen`, los campos `jornada`, `forma_pago` y `horario_obra`,
y las reglas de traslado, término, sueldo, jornada y legajo.

Falta, para que el lector del contrato marco llene toda la ficha que describe
`agente/instrucciones/01-contrato-base.md`:

> Agente: revisé `lib/tipos/documento.ts` contra la ficha del contrato marco de la
> instrucción 01. Ya están partes, obra, dirección, faena, fechas, condiciones de pago y
> horario de la obra. Faltan tres datos como campo propio en `CAMPOS_DE_MARCO`, cada uno
> con su página y su cita:
> 1. `alcance_faena`: qué incluye y qué no incluye la faena (cláusula segunda: empaste,
>    sellado, pintura interior y exterior, barniz, retoques; «no forman parte otras
>    faenas»). Sirve para juzgar si una función cubre la faena.
> 2. `monto`: el precio del contrato (cláusula cuarta, $186.500.000 más IVA). No se
>    compara con el sueldo de nadie: es para estados de pago y retenciones.
> 3. `retenciones`: el 5 % de garantía, cuándo se devuelve y cuándo el mandante puede
>    retener (cláusula quinta, números 5 y 6, y cláusula novena, número 4).
> Además, dos cosas de comportamiento que pide la 01: que la ficha se lea una sola vez y
> la confirme una persona antes de usarse, y que un anexo del contrato marco actualice la
> ficha y vuelva a revisar solo a los trabajadores afectados. ¿Eso ya está o falta?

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
