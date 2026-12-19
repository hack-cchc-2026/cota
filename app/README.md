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
