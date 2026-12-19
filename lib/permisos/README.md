# lib/permisos/

La función de alcance: dado quién eres, qué obras, contratistas y trabajadores puedes ver.

**Área dueña:** plataforma.

Toda consulta a la base pasa por aquí: pantallas, servidor y herramientas del agente.

## Cómo se usa

`alcance(quien)` devuelve un filtro por tabla. Cada consulta pone el suyo en el `where`,
también en los `include` de listas:

```ts
const sesion = await exigirUsuario("contratista"); // de lib/sesion
const ver = alcance(sesion.quien);

await db.trabajador.findMany({ where: ver.trabajadores });
await db.asignacion.findFirst({ where: { AND: [{ id }, ver.asignaciones] } });
```

Una fila fuera del alcance no aparece aunque se pida por su id: la consulta devuelve `null`
y la pantalla responde que no existe.

`quien` es una persona con cuenta, un trabajador que entró con su enlace, o el agente
actuando por cuenta de una parte:

```ts
alcance({ tipo: "parte", ...evento.porCuentaDe, obraId: evento.obraId });
```

Ver no es poder. Antes de cambiar algo, el servidor pregunta además `puede(quien, accion)`.

## Pruebas

Corren contra los datos de la demo:

```bash
pnpm db:seed
pnpm exec tsx --test lib/permisos/permisos.test.ts
```

## Lo que la constructora no ve

- A quien solo fue invitado o postuló: una asignación con solicitud entra a su alcance cuando el
  contratista la aceptó.
- Lo que pasa entre el trabajador y su empleador antes del contrato: en la bitácora, la
  invitación, la solicitud y su respuesta, los consentimientos y los datos de contratación; en
  los avisos, lo que el trabajador le escribe a su empleador (claves `solicitud-enviada:` y
  `objetado:`).

## Ver la fila no es abrir el archivo

`porQueNoSeAbre(quien, documento)`, en `archivos.ts`, devuelve el motivo si esa persona no puede
abrir el archivo, o `null`. La constructora no abre exámenes, permisos de trabajo ni antecedentes: ve
la conclusión. Las planillas las abre solo el administrador de obra. Toda pantalla o ruta que
muestre el contenido de un archivo pregunta primero.

## Pendiente de legal

Qué documentos puede ver la constructora por su derecho de información. Mientras no esté
confirmado, la lista de `DOCUMENTOS_DEL_MANDANTE` es provisoria.
