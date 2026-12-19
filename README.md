# Cota

Repositorio del equipo **Cota** en el Hack 2026 CChC (18 al 20 de diciembre de 2026).

## Qué es

Una plataforma donde un agente mantiene coherente la cadena mandante → contratista → trabajador de una obra, en el papel y en la práctica. El agente cruza tres cosas, siempre con evidencia:

1. **Papel contra papel:** el contrato de cada trabajador contra el contrato entre mandante y contratista.
2. **Papel contra práctica:** quién entró a la obra cada día y en qué faena, contra los contratos.
3. **Práctica contra pago:** los días trabajados contra lo pagado y cotizado.

Track 3, «Agentes para la cadena de valor».

## Para trabajar en el repositorio

Todo está en [CLAUDE.md](CLAUDE.md): qué se construye, quién es dueño de cada carpeta, las reglas de git y cómo funciona el agente.

## Para correrlo en local

Necesita Node 22 o superior, pnpm y Docker.

```bash
pnpm install
cp .env.example .env   # y completa DATABASE_URL con la línea que trae comentada
pnpm db:up             # Postgres local en el puerto 5435
pnpm db:push           # aplica el modelo de datos
pnpm db:seed           # carga los datos inventados de la demo; borra lo que haya
pnpm dev               # http://localhost:3000
pnpm worker            # en otra terminal: toma los eventos y corre el agente (pide ANTHROPIC_API_KEY)
```

Antes de integrar a `main`: `pnpm type-check`.

Las pruebas: `pnpm test` corre las que no necesitan nada (reglas, lectores, formatos, planillas).
`pnpm test:base` corre las de permisos y de la cola: piden la base recién cargada con
`pnpm db:seed` y el proceso de fondo detenido.

## El despliegue

Corre en Railway:

- **Un solo servicio** levanta la web y el proceso de fondo juntos, porque los dos leen la
  misma carpeta de archivos subidos. Arranca con `pnpm produccion`, que primero aplica el
  modelo de datos (`prisma db push`).
- **Un volumen** montado en `/data` guarda esos archivos; `ALMACEN_DIR` apunta a
  `/data/uploads`.
- **Variables del servicio:** `DATABASE_URL` (la del Postgres del proyecto),
  `ALMACEN_DIR`, `SESSION_SECRET`, `ANTHROPIC_API_KEY`, `RAILPACK_START_CMD`
  (`pnpm produccion`) y `RAILPACK_NODE_VERSION` (`22`). Los valores viven solo en Railway.
- **Para saber si está arriba:** `GET /api/salud` responde si la web llega a la base, si el
  proceso de fondo dio su señal de vida en los últimos minutos y cuánto lleva esperando la
  cola. No entrega datos de ninguna obra.

Cuando el servicio arranca con la base vacía, carga solo los datos inventados de la demo.
Para volver a cargarlos después hay que correr `pnpm db:seed --borrar-todo` desde dentro
del servicio: la base no acepta conexiones desde fuera. Ese comando borra todo lo que haya.
