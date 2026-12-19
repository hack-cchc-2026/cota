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

## La carpeta de la demo

`carpeta.ts` tiene a diez pintores nuevos de Pinturas Soto. Nueve entran a la nómina sin
papeles (`cargarNomina`, también al arrancar el servicio desplegado); el décimo no está, para
que el agente lo encuentre. `pnpm demo:carpeta` escribe sus 42 archivos, mezclados y con
nombres que no dicen nada, en `docs/demo/carpeta-pinturas-soto/`: a uno le falta el
reglamento interno, uno trae el examen de altura vencido y sobra una cotización que no es de
nadie. Esa carpeta es la que se sube en «la carpeta completa».
