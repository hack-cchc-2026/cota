# lib/casos

Los casos que lleva el agente, leídos para cada rol. La forma del caso está en
`lib/tipos/caso.ts` y las tablas (`Caso`, `PasoCaso`) en `prisma/schema.prisma`. Los escribe
el agente; aquí solo se leen.

- `casosDe(quien, filtro?)`: los casos que quien mira puede ver (`alcance(quien).casos`), con
  el texto de su rol, los pasos y si le toca decidir la propuesta (`puedeDecidir`). Por defecto
  trae los que siguen sin cerrar, primero los que esperan aprobación.
- `casoDe(quien, id)`: uno solo, o `null`.

El trabajador ve un caso suyo solo si el agente le escribió un texto, y nunca la propuesta ni
las evidencias.
