# Plantilla de ficha legal

Copia este formato para cada tema y cada punto abierto. Una ficha, un archivo.

```
# [Identificador] · [Título corto del punto]

**Estado:** PROPUESTA | VERIFICADA EN LEYCHILE, PENDIENTE DE CONFIRMACIÓN | CONFIRMADA POR EL ABOGADO | BLOQUEADA
**Auditoría:** APRUEBA | APRUEBA CON CAMBIOS | NO APRUEBA | SIN AUDITAR (fecha)
**Consulta a LeyChile:** dd de mes de aaaa, hh:mm (hora de Chile)
**Origen del punto:** archivo y línea donde nace (o sección 15 de CLAUDE.md)

## Pregunta
Una frase.

## Respuesta propuesta
Dos a cuatro líneas. Lo primero que quiere saber quien decide.
[POR CONFIRMAR CON EL ABOGADO]

## Respaldo
| Norma | Artículo | Texto vigente (literal, breve) | Vigencia a la fecha de consulta | Dato de la norma en LeyChile |
|---|---|---|---|---|

Criterio administrativo o judicial, solo si hace falta: organismo, número, fecha, y si fue
reconsiderado.

## Excepciones y zonas grises
- Lectura A: ... riesgo si se adopta: ...
- Lectura B: ... riesgo si se adopta: ...

## Qué debe decir la plataforma
Texto para pantalla o mensaje, en español neutro, de "usted", corto. Si no hay texto, escribe
"no aplica".

## Qué debe hacer el agente
Regla o instrucción en una o dos líneas. Si implica cambiar código o instrucciones de otra
área, anótalo también en `contenido/legal/cambios-propuestos.md`.

## Riesgo de afirmarlo mal
Una o dos líneas: a quién perjudica y cómo.

## Lo que no se pudo verificar
Lista, o "nada".

## Relacionado
Enlaces a otras fichas y a los archivos del repo que dependen de este punto.
```

## Reglas de uso

- Una ficha nunca pasa de "verificada, pendiente de confirmación" por decisión de quien la
  redacta. "Confirmada por el abogado" la escribe el abogado.
- Si un campo no se pudo llenar con una fuente verificada, queda "sin verificar" y el estado
  no avanza.
- El texto literal de la norma va entre comillas rectas y no se parafrasea dentro de ellas.
