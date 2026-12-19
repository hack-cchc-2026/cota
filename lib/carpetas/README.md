# lib/carpetas

La carpeta completa: el contratista sube de una vez muchos archivos mezclados, sin decir qué
es cada uno ni de quién, y el agente los ordena.

## Cómo circula

1. `recibirCarpeta(quien, contratoMarcoId, datos)` guarda los archivos del campo `archivos`
   como `Documento` de tipo `otro`, con `carpetaId` y sin asignación, crea la `Carpeta` en
   `recibida` y deja **un** evento `carpeta_recibida`. Hasta 80 archivos por carpeta; si uno
   no vale, no queda ninguno.
2. El agente lee cada archivo y escribe: en cada `Documento`, su `lectura` y su
   `clasificacion` (qué es, de quién y por qué); si es de alguien que ya está en el contrato
   marco, también `asignacionId`, `tipo` y `papel`. En la `Carpeta`, el `resultado` (resumen
   por trabajador, lo que falta, lo vencido y lo que no pudo asignar) y el estado `ordenada`.
   El agente nunca crea trabajadores ni aprueba ingresos.
3. La persona revisa, con las funciones de `ordenar.ts`:
   - `moverArchivo`: corrige de quién es un archivo, o dice que no es de nadie. Pide un
     motivo, que queda como criterio de la obra (`Correccion` con regla `carpeta`), y vuelve
     a pedir la revisión de los legajos que cambian.
   - `aceptarTrabajadorNuevo`: crea al trabajador que el agente encontró y no estaba en la
     lista, le pasa sus archivos y pide la revisión de su legajo.
   - `confirmarCarpeta`: da por buena la asignación.

`carpetasDe(quien)` las lee. Solo el contratista dueño las ve: la constructora ve el
resultado en cada legajo, no los archivos sueltos (`alcance(quien).carpetas` y la regla de
`documentos` en `lib/permisos`).

Las pantallas usan `subirCarpeta`, `confirmar`, `mover` y `aceptarNuevo` de
`app/contratista/carpeta/acciones.ts`, que vuelven a `/contratista/carpeta?carpeta=<id>` con
`&falla=<código>` cuando algo no se pudo.

La carpeta de ejemplo para la demo está en `docs/demo/carpeta-pinturas-soto/` y sale de
`prisma/carpeta.ts`.
