# app/

Pantallas y servidor web, agrupadas por rol: administrador, administrativo, contratista y trabajador.

**Área dueña:** plataforma.

La web no llama al modelo. Cuando alguien sube algo, lo guarda y deja un evento para el proceso de fondo.

## Cómo se entra

- `/entrar`: se elige un usuario de prueba, sin contraseña. Es una entrada de demostración
  y así se dice en pantalla.
- `/t/<código>`: el enlace personal de un trabajador. Lo deja en su carpeta sin crear cuenta.

Cada rol tiene su carpeta (`administrador/`, `administrativo/`, `contratista/`,
`trabajador/`). Toda pantalla y toda acción empieza con `exigirUsuario(rol)` o
`exigirTrabajador()` de `lib/sesion` y consulta la base con el filtro de `lib/permisos`.
Lo que comparten las pantallas está en `_ui/`.

## Cómo se sube un documento

- `/contratista/cargar`: el contratista carga un trabajador con su legajo, o agrega
  documentos a uno que ya tiene.
- `/administrador/contrato-marco/<id>`: el administrador sube el contrato marco.

Las dos guardan los archivos con `lib/documentos.ts`, crean las filas de `Documento` y
dejan un evento con `lib/eventos.ts`. El formato se reconoce por el contenido del archivo.

Los archivos subidos no tienen dirección pública. Salen solo por `/documentos/<id>`, que
los entrega a quien tiene ese documento en su alcance.

## La bandeja y el legajo

- `/administrativo`: la bandeja de ingresos. Cada trabajador llega con su veredicto y se
  agrupa según lo que falta: por aprobar, con observaciones, en revisión o ya decidido.
- `/legajo/<asignación>`: el legajo de un trabajador, para los tres roles con cuenta. A un
  lado el documento y al otro lo que leyó el agente. Al elegir una cita, su texto queda
  marcado en el documento; lo elegido viaja en la dirección (`?doc=` y `?cita=`).

En el legajo, el administrativo aprueba o rechaza el ingreso (solo se aprueba a alguien
con veredicto apto) y cualquiera de la constructora puede corregir el veredicto
escribiendo por qué. Esa corrección se guarda en `Correccion`, ligada a la obra, y es lo
que el agente lee después como criterio. El contratista ve lo mismo sin poder decidir.

## El expediente del mandante

- `/expediente`: lleva al expediente de la obra (si hay más de una, las lista).
- `/expediente/<obra>`: por cada contratista, sus trabajadores y, por trabajador, cómo está
  cada documento pedido: al día, falta, sin firma, con observación o en revisión.

Los datos salen de `expedienteDeObra(ver, obraId)` en `lib/expediente/`, ya filtrados por
alcance. Las columnas son el contrato de trabajo y los papeles de `PAPELES_EXIGIDOS`.
