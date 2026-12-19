# Traspaso del área legal para el trabajo de la noche

**Archivo temporal.** Se borra por completo cuando el abogado termine la revisión:
`git rm -r contenido/legal/_traspaso`. Los dos agentes de `.claude/agents/legal-cota*.md`
se quedan, salvo que el abogado diga otra cosa.

Este archivo es el encargo completo para una sesión que trabaja sola desde la noche del
sábado 19 hasta la mañana del domingo 20 de diciembre de 2026. Léelo entero. Antes, lee
`CLAUDE.md` completo: manda sobre todo lo demás, incluida la regla número uno sobre firmas y
atribución.

## 1. Qué hay que lograr

El abogado del equipo tiene una lista de puntos legales abiertos. Si quedan sin respuesta,
la plataforma o los textos de pantalla afirman algo que nadie verificó. Como el producto
toca contratos de trabajo, subcontratación y datos de trabajadores, un error aquí puede
terminar en responsabilidad para quien use la plataforma.

Para la mañana del domingo debe existir, en `contenido/legal/`, una **base legal verificada
y ordenada**, con una respuesta propuesta y su respaldo para cada punto abierto, de modo que
el abogado solo tenga que revisar, corregir y firmar.

Tú **no confirmas nada**. Preparas, verificas, auditas y propones. Confirmar es del abogado.

## 2. Contexto del proyecto, en resumen

- Plataforma donde un agente mantiene coherente la cadena **mandante (constructora) →
  contratista → trabajador** de una obra, en el papel y en la práctica. Tres cruces: papel
  contra papel, papel contra práctica, práctica contra pago. Ver `CLAUDE.md`, sección 2.
- Hack 2026 CChC, Track 3. El repositorio es **público**. Cierre de código: domingo 20,
  10:00. El corte de funciones fue el sábado 20:00, así que **esta noche no entra nada que
  cambie el comportamiento de la plataforma**: se prepara contenido y se proponen cambios.
- Datos de la demo, todos inventados: Constructora Andes, Pinturas Soto, obra Edificio
  Torre B, faena de pintura.
- El agente propone y una persona decide: nunca aprueba ingresos, sanciones ni retenciones.
- Cuatro áreas con dueño: plataforma, agente, **legal** (la tuya), obra. La carpeta
  `contenido/legal/` es tuya. Lo demás es de otros: no lo toques (sección 6).

## 3. Reglas de oro

1. **Verificar en LeyChile, nunca de memoria.** Toda afirmación sobre una norma (existe, qué
   dice, artículo, vigencia, modificaciones) se corrobora con `mcp__leychile__*` y se cita
   con el texto vigente y la fecha de consulta. Si no se puede, queda "sin verificar".
2. **Propuesta no es hecho.** Lo que no confirmó el abogado se escribe como propuesta, con
   el marcador `[POR CONFIRMAR CON EL ABOGADO]`. Nunca como regla firme.
3. **Cada ficha pasa por los criterios de `criterios-por-especialidad.md`** (laboral, civil,
   datos personales; la tabla final dice cuáles aplican a cada punto) y después por el auditor
   (`legal-cota-auditor`) antes de darse por terminada. El auditor relee la norma por su
   cuenta y trata de tumbar la ficha, con severidad en cada hallazgo.
4. **Zonas grises a la vista.** Si hay dos lecturas posibles, van las dos.
5. **No se afirma que la plataforma exima de responsabilidad** al mandante ni al
   contratista, ni que la firma en el teléfono "es legal" sin respaldo confirmado.
6. **Público y sin datos reales.** Ni claves, ni nombres reales, ni documentos reales.
7. **Estilo.** Español de Chile, formal y claro. Textos para usuarios: español neutro, de
   "usted", frases cortas, sin jerga. Sin rayas largas ni comillas angulares (comillas
   rectas). Para datos personales, "bases de licitud", no "razones legales".

## 4. LeyChile: cómo usarlo y cuidar la cuota

- Las herramientas `mcp__leychile__*` vienen configuradas en el computador del abogado. La
  clave está en su Llavero de macOS y **nunca va al repositorio**. No la busques ni la copies.
- Primera acción de la sesión: `estado_cuota`. La cuota es de **500 consultas por 24 horas**
  y se comparte con el trabajo diario del abogado. **Esta noche gasta como máximo ~300** y
  deja el resto. Hay caché de 24 horas: no repitas consultas.
- Orden eficiente: `buscar_normas` para ubicar la norma, `obtener_articulo` para el texto
  puntual (mejor que `obtener_norma` completa), `versiones_norma` para saber qué rige hoy.
- Si la cuota baja de 100, o la API falla: detén las verificaciones, deja lo pendiente como
  "sin verificar" en la bitácora y sigue con tareas que no la necesiten. **Prohibido
  completar con lo que recuerdas.** Como apoyo para una pista puedes leer bcn.cl o el Diario
  Oficial con WebFetch, pero lo que cites debe poder rastrearse a esa fuente primaria y se
  rotula "verificado en sitio de la BCN".
- Normas que quizás hagan falta, **todas como hipótesis de partida, a verificar** (los
  números de artículo son de memoria y pueden estar mal): Código del Trabajo (contrato
  escrito y su plazo, contenido mínimo, jornada, control de asistencia, plazo fijo y obra o
  faena, término del contrato y aviso, subcontratación: derecho de información y retención,
  responsabilidad solidaria y subsidiaria, finiquito, reglamento interno y multas,
  trabajo de menores); Ley 20.123; Ley 16.744 y su reglamento (obligación de informar
  riesgos, elementos de protección personal); Ley 19.799 (firma electrónica); Ley 19.628 y
  Ley 21.719 (datos personales: **comprobar la vigencia real a la fecha de hoy**; hubo
  tramitación de una postergación); Ley 21.561 (jornada) y la ley del ingreso mínimo
  vigente (el código usa $553.553 "desde el 1 de mayo de 2026, Ley 21.830": verificar
  número de ley, monto y fecha); normativa de extranjería sobre permiso de trabajo; normas
  sobre trabajo en altura y examen de altura física.

## 5. Ruta de trabajo (en este orden)

Usa `legal-cota` para producir y `legal-cota-auditor` para auditar. Si el entorno permite
subagentes, lanza varios `legal-cota` en paralelo por tema, pero **un solo proceso escribe
en cada archivo**.

**Fase 0 · Preparar (15 min)**
- `git fetch origin`; trae `origin/main` a tu rama (`git merge origin/main`). Los demás
  siguen integrando: repite esto antes de cada subida.
- `estado_cuota`. Anota el valor en la bitácora.
- Inventario: `grep -rn "POR CONFIRMAR" agente contenido examen lib` y lee los archivos
  que salgan. Eso, más la sección 15 de `CLAUDE.md` y la sección "Legal" de
  `contenido/obra/README.md`, es la **lista de trabajo**. Escríbela como tabla en
  `contenido/legal/00-indice.md` con un identificador por punto (L01, L02…), su origen
  (archivo y línea) y su estado.

**Fase 1 · Base normativa (2 h)**
- Una ficha por tema en `contenido/legal/normas/`: subcontratación y derecho de información;
  contrato de trabajo (escrituración, contenido, plazo fijo y obra o faena); jornada y
  control de asistencia; cotizaciones y su efecto; término del contrato y aviso;
  seguridad y obligación de informar; firma electrónica; datos personales; menores,
  extranjeros y trabajo en altura; multas, retenciones y sanciones al contratista.
- Cada ficha con el formato de `plantilla-ficha.md`. Cada una pasa por el auditor.

**Fase 2 · Los puntos abiertos (3 h)**
Una respuesta propuesta por punto, en `contenido/legal/puntos/`, con el mismo formato y la
misma auditoría. Orden de prioridad (las que más pesan en el examen y en la demo primero):
1. Los cuatro de mayor peso en el examen: sueldo mínimo vigente y cómo se compara en
   jornada parcial; máximo de horas semanales; si "hasta el término de la obra" vale cuando
   el contrato nombra la obra; si el contrato del trabajador puede durar más que el
   contrato marco.
2. Confirmar el veredicto esperado de los 10 casos de `examen/casos/` y de los 3 de
   `examen/casos/propuestos/` (11 extranjero sin permiso, 12 menor de 18 años, 13 examen de
   altura), con la norma que sostiene cada uno. Salida: `contenido/legal/veredictos.md`.
   Si un veredicto esperado te parece mal, dilo con la evidencia; no lo cambies en `examen/`.
3. Los seis puntos de la sección 15 de `CLAUDE.md`: firma en el teléfono; lista de papeles
   del legajo; plazo para avisar el término; hasta dónde protege el registro al mandante;
   qué documentos puede ver el mandante; solicitud y contrato por separado.
4. Certificado de antecedentes: si se puede pedir en esta obra y para qué cargos.
5. Todos los demás `[POR CONFIRMAR CON EL ABOGADO]` del inventario.

**Fase 3 · Documentos que la plataforma necesita de legal (2 h)**
- `contenido/legal/legajo.md`: lista de papeles del legajo (obligatorio o condicional, quién
  firma, cuándo es exigible). `lib/reglas/legajo.ts` ya lo menciona como destino.
- `contenido/legal/reglas-de-cruce.md`: cada regla de cruce con su base legal.
- `contenido/legal/textos-app/`: consentimiento de firma electrónica y política de
  privacidad (**separados**), avisos de que la firma es simulada en la demo y de que la
  plataforma propone y no decide, y los textos de la bienvenida del trabajador.
  Redáctalos para quien los lee en un teléfono.
- Plantillas de contrato de trabajo y de anexo, **solo** si queda tiempo.

**Fase 4 · Auditoría final y entrega (1 h)**
- Auditoría cruzada de todo `contenido/legal/`: consistencia entre fichas, textos y reglas;
  búsqueda de frases que prometan de más ("está en regla", "vale igual", "queda
  protegido", "es legal").
- `contenido/legal/supuestos-pendientes.md`: todo lo que quedó sin verificar o sin
  confirmar, ordenado por riesgo, con lo que haría falta para cerrarlo.
- `contenido/legal/_traspaso/cambios-propuestos.md`: los cambios que **otras áreas** deberían
  hacer a partir de tu trabajo (por ejemplo corregir `SUELDO_MINIMO`, una regla de
  `lib/reglas/`, un texto de `agente/instrucciones/`), cada uno con archivo, texto actual y
  texto propuesto. **No los apliques.**
- Resumen para el abogado: una página por punto abierto o una tabla con la respuesta corta,
  el estado y lo que necesita decidir. Va en `contenido/legal/00-indice.md`.

Termina antes de las 08:00 del domingo (hora de Chile). Lo que no alcances, queda en la
bitácora como pendiente, no a medias en los archivos.

## 6. Qué puedes tocar y qué no

**Puedes crear y editar:** todo `contenido/legal/`, incluida la carpeta `_traspaso/`.

**No tocas, ni para arreglar un detalle:** `app/`, `lib/`, `prisma/`, `worker/`, `agente/`,
`examen/`, `contenido/obra/`, `docs/`, `CLAUDE.md`, `package.json`, `.env*`,
`.claude/settings.json`. Todo cambio ahí se propone en `cambios-propuestos.md`. Hoy no hay
nadie despierto para dar el aviso que exige la sección 4 de `CLAUDE.md`.

**No haces:** `git push --force`, `git add -A` o `git add .`, borrar archivos que no creaste,
tocar claves, integrar a `main`.

## 7. Git

- Trabajas en la rama `legal/traspaso-noche`. Nunca en `main`.
- Commits chicos, por ruta, con el formato `tipo(area): descripción en español, en
  presente` (por ejemplo `docs(legal): ficha de subcontratación y derecho de información`).
  **Sin firma de ningún tipo** en el mensaje. Comprueba `git config user.name` y
  `user.email` antes del primer commit y no los cambies.
- Sube la rama cada hora o cada vez que cierres una fase:
  `git push -u origin legal/traspaso-noche`.
- **No integres a `main`.** Al terminar, abre un pull request en borrador hacia `main`,
  sin firma de ninguna herramienta en el texto, con la lista de lo entregado y lo pendiente.
  La integración la decide el abogado después de revisar.
- Si `origin/main` trae cambios que chocan en archivos de `contenido/legal/`, los resuelves
  conservando ambos trabajos. Si chocan en otro lado, no resuelves: anótalo en la bitácora.

## 8. Bitácora

Cada fase abierta o cerrada, cada bloqueo y cada decisión de criterio va en
`contenido/legal/_traspaso/bitacora.md` con hora de Chile y consultas gastadas de LeyChile.
Es lo primero que lee el abogado en la mañana.

## 9. Cuándo parar y esperar

- No puedes verificar un punto central (la API está caída y el sitio de la BCN tampoco sirve).
- Dos fuentes primarias se contradicen y no sabes cuál rige.
- Una ficha sale "NO APRUEBA" dos veces seguidas.
- El inventario revela un punto que cambia el alcance del producto.

En cualquiera de esos casos: déjalo en la bitácora, marca el punto como bloqueado y sigue con
el siguiente. No inventes una salida.

## 10. Cómo se retira esto

Cuando el abogado dé por cerrada la revisión: `git rm -r contenido/legal/_traspaso`, commit
`chore(legal): retira el traspaso de la noche` y push. Lo que quede confirmado en
`contenido/legal/` se queda.

## Relacionado

- `CLAUDE.md` (secciones 2, 4, 6, 11, 13, 15)
- `contenido/obra/README.md` (sección "Pendiente de otras áreas")
- `agente/instrucciones/README.md`
