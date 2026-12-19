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
