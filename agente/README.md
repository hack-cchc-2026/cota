# agente/

El agente: bucle, herramientas y lectores de documentos.

**Área dueña:** agente.

- `instrucciones/` — cómo se comporta el agente en cada situación, en texto. Área dueña: obra.

## Cuando el contratista no responde

`plazosSinRespuesta()` de `plazos.ts` busca los pedidos que cumplieron su plazo y devuelve los
eventos para la cola. La llama el reloj de `worker/`, cada minuto:

```ts
for (const { evento, clave } of await plazosSinRespuesta()) await encolar(db, evento, clave)
```

Los plazos están en `lib/reglas/plazos.ts` y salen de `instrucciones/11-contratista-no-responde.md`.

Antes de integrar cualquier cambio aquí se corre el examen.
