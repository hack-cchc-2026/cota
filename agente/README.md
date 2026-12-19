# agente/

El agente: bucle, herramientas y lectores de documentos.

**Área dueña:** agente.

- `instrucciones/` — cómo se comporta el agente en cada situación, en texto. Área dueña: obra.

## Lo que despierta el reloj

`plazosVencidos()` de `reloj.ts` devuelve, como eventos para la cola, todo lo que toca hacer ahora.
La llama el reloj de `worker/`, cada minuto:

```ts
for (const { evento, clave } of await plazosVencidos()) await encolar(db, evento, clave)
```

La clave impide dar dos veces el mismo paso. Lo que revisa:

| Qué | Cuándo |
|---|---|
| Falta la asistencia o la ficha del día | A las 9:00 se recuerda; a las 10:00 se avisa al administrador. Solo en días que abre la obra, según el horario del contrato marco |
| El contratista no responde un pedido | Los plazos de `instrucciones/11-contratista-no-responde.md` |
| Vence el examen de altura o el permiso de alguien con ingreso aprobado | 30 y 7 días antes, y al vencer: ese día se revisa otra vez su veredicto |
| Cierre de mes | Al terminar el día 10 |

## El contrato marco y sus anexos

Un contrato marco completo reemplaza las reglas. Un anexo firmado por las dos partes, subido igual
que un contrato marco, cambia solo los datos que trae, y cada dato guarda de qué documento salió. En
los dos casos las partes confirman otra vez y se revisa de nuevo solo a los trabajadores que el
código mide distinto con las reglas nuevas. Un anexo sin firmar o un archivo que no es el contrato no
cambia nada.

Antes de integrar cualquier cambio aquí se corre el examen.
