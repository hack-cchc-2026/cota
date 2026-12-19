# examen/casos/propuestos/

Casos nuevos que todavía **no entran al examen**. Están en esta carpeta, y no junto a los
diez, porque `pnpm examen` y `pnpm db:seed` cargan todo archivo `NN-nombre.md` de
`examen/casos/`: si se movieran ahora, la carga de datos fallaría (no tienen receta en
`prisma/seed.ts`) y el examen bajaría (el agente no tiene todavía estas reglas).

| Caso | Qué prueba | Esperado |
|---|---|---|
| 11 | Extranjero con pasaporte y RUT provisorio, sin permiso de trabajo vigente | no apto |
| 12 | Menor de 18 años, por la fecha de nacimiento del contrato | no apto |
| 13 | Pintor de fachadas (trabajo en altura) sin examen de altura física vigente | no apto |

Tienen el mismo formato que los demás. En el 11 y el 13 el error está en una cuarta línea
de «Papeles del legajo».

## Qué falta para subirlos al examen

- **Agente:** un dato de fecha de nacimiento y de tipo de identificación en la ficha del
  trabajador; las reglas de permiso de trabajo, edad mínima y examen de altura para
  faenas en altura; y que el RUT provisorio pase la validación de RUT.
- **Plataforma:** las recetas de los casos 11, 12 y 13 y los códigos de los dos papeles
  nuevos en `prisma/seed.ts`.
- **Legal:** confirmar los tres veredictos y las normas que los sostienen.

Cuando eso esté, se mueven a `examen/casos/` con un solo commit.
