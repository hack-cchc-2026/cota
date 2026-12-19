# prisma/

Modelo de datos y datos inventados de la demo.

**Área dueña:** plataforma. `schema.prisma` lo edita solo plataforma; si necesitas un campo, pídelo.

Durante el evento el modelo se aplica con `prisma db push`, sin carpeta de migraciones.

## Datos para los casos del agente

`casos.ts` agrega lo que el parte de la mañana y la revisión de desvinculación necesitan para
mostrar algo: tres pintores de Pinturas Soto con contrato que vence cinco días después de la
carga, y Hernán Poblete con noviembre sin cotizar. La fecha de vencimiento se calcula el día
en que se carga. `pnpm db:seed` lo incluye, y el servicio desplegado lo agrega al arrancar si
falta (`completarCasos`), sin borrar nada.
