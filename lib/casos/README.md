# lib/casos

Los casos que lleva el agente, leídos para cada rol. La forma del caso está en
`lib/tipos/caso.ts` y las tablas (`Caso`, `PasoCaso`) en `prisma/schema.prisma`. Los escribe
el agente; aquí solo se leen.

- `casosDe(quien, filtro?)`: los casos que quien mira puede ver (`alcance(quien).casos`), con
  el texto de su rol, los pasos y si le toca decidir la propuesta (`puedeDecidir`). Por defecto
  trae los que siguen sin cerrar, primero los que esperan aprobación.
- `casoDe(quien, id)`: uno solo, o `null`.

El trabajador ve un caso suyo solo si el agente le escribió un texto, y nunca la propuesta,
las evidencias, ni los pasos (traen lo que pasó entre las empresas, como el motivo de un rechazo).

## Decidir la propuesta de un caso

`decidir.ts` es lo único que ejecuta lo que el agente propone, y siempre por mano de una persona:

- `aprobarPropuesta(quien, nombre, casoId)`: si la propuesta es enviar a firma un borrador, lo
  envía (firma simulada); marca la `Propuesta` como aprobada, deja el paso y cierra el caso.
- `rechazarPropuesta(quien, nombre, casoId, motivo)`: el motivo (mínimo 10 caracteres) queda
  como criterio de la obra, ligado al caso y a su tipo; el caso vuelve a quedar abierto.

Las dos fallan con `RechazoDeCaso` (los mensajes están en `fallas.ts`) si el caso no está a la
vista de quien llama, si ya no espera respuesta o si la decisión es de la otra parte. Las
pantallas las usan por `aprobarCaso` y `rechazarCaso` de `app/casos/acciones.ts`, que vuelven a
`/casos?caso=<id>` con `&falla=<código>` cuando algo no se pudo.

## Revisar antes de desvincular

`desvincular.ts`: `pedirRevisionDeDesvinculacion(quien, asignacionId, { causal, fechaTermino,
hechos })` deja el evento `revision_de_desvinculacion` por cuenta del contratista. No
desvincula a nadie: el agente devuelve un caso con los riesgos, lo que falta y la carta
redactada, y nada se envía sin que una persona lo apruebe. `causalesDeDesvinculacion()` trae
las causales del selector desde `contenido/legal/desvinculacion.json`, que sigue por confirmar
por legal. La pantalla usa `pedirDesvinculacion` de `app/casos/acciones.ts`.

## Mediar entre las partes

- `rechazarPropuesta` acepta una contrapropuesta. El motivo del rechazo lo lee solo el lado de
  quien rechaza; la contrapropuesta va para la otra parte.
- `observarCaso`: la constructora deja una observación que el contratista lee dentro del caso.
- Las dos dejan el evento `mediacion`, para que el agente arme la propuesta nueva o le diga al
  contratista qué hacer. `PasoCaso.soloPara` decide qué lado lee cada paso, y `casosDe` lo filtra.
