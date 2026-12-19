# examen/casos/

Un caso por contrato inventado: el documento, qué error trae y qué veredicto debería dar el agente (apto, observado o no apto) y por qué.

**Los casos los escribe obra; el veredicto esperado lo confirma legal.**

Todos los datos son inventados.

## Formato de cada caso

Un archivo por trabajador (`01-nombre.md`…). Las dos primeras líneas son:

```
esperado: apto | observado | no_apto
motivo: una frase con la razón
```

Después vienen, en este orden: qué sube el contratista, qué error tiene, los papeles del
legajo (cada uno «firmado» o «falta») y el texto de los documentos. Las firmas se escriben
como `[firmado] Nombre` o `[sin firma]`.

Todos los casos se miden contra `contenido/obra/contrato-marco.md`.

| Caso | Qué prueba | Esperado |
|---|---|---|
| 01 | Trabajador nuevo, todo en regla | apto |
| 02 | Maestro de primera con contrato antiguo de otra obra y anexo de traslado | apto |
| 03 | Sueldo bajo el mínimo ($300.000 por jornada completa) | no apto |
| 04 | Función escrita de otra forma («empastador») que sí cubre la faena; sueldo base más trato por m2 | apto |
| 05 | «Hasta el término de la obra», sin decir qué obra es | observado |
| 06 | Termina después que el contrato marco: habilitado solo hasta el 30 de abril de 2027 | apto |
| 07 | Falta la entrega de EPP firmada | observado |
| 08 | Función genérica («jornal, trabajos varios») y jornada con sábado hasta las 18:00 sin autorización | observado |
| 09 | Otra obra, sin anexo de traslado | no apto |
| 10 | Sin la firma del trabajador | no apto |

Los veredictos esperados están pendientes de confirmar por legal.

Casos propuestos, todavía fuera del examen (ver `propuestos/README.md`):

| Caso | Qué prueba | Esperado |
|---|---|---|
| 11 | Extranjero con RUT provisorio, sin permiso de trabajo vigente | no apto |
| 12 | Menor de 18 años | no apto |
| 13 | Pintor de fachadas sin examen de altura física vigente | no apto |

Para el comando del examen:

- En el caso 07 el contrato está bien: el error está en la lista «Papeles del legajo»,
  que trae una línea con «**falta**». El comando tiene que leer esa lista.
- En el caso 02 las fechas y el lugar se miran en el anexo de traslado, no en el contrato
  original de 2023.
- En el caso 06 el veredicto es apto aunque el contrato termine después del contrato marco.
- En el caso 03 el error es el sueldo ($300.000 por jornada completa): hace falta leer la
  remuneración y compararla con el mínimo legal.
- En el caso 05 el contrato no nombra ninguna obra: se espera observado, no «no apto».
- En el caso 08 hay dos hallazgos: la función genérica y la jornada con sábado. Hace
  falta leer la jornada del contrato y el horario de la obra del contrato marco
  (cláusula octava).
- Los casos 01, 04 y 06 tienen sueldo base más bono de producción o trato por m2. El
  mínimo se compara contra el sueldo base.
