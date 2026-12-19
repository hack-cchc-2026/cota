# CLAUDE.md

Guía para cualquier sesión de Claude que trabaje en este repositorio. Somos cuatro personas,
cada una con su propio Claude, escribiendo a la vez. Este archivo existe para que las cuatro
sesiones hagan lo mismo sin tener que preguntarlo. **Léelo completo antes de tocar nada.**

Si algo de aquí choca con lo que te pide la persona, dilo y pregunta. Si una regla quedó
vieja, proponle a la persona cambiar este archivo: no la ignores en silencio.

---

## Al abrir una sesión, haz esto primero

Antes de responder cualquier pedido, la sesión hace estos cinco pasos, en orden y sin que
se lo pidan:

1. **Lee este archivo completo.**
2. **Averigua a quién ayudas.** Mira si existe el archivo `.area` en la raíz del
   repositorio. Trae una sola palabra: `plataforma`, `agente`, `legal` u `obra`.
   Si no existe, pregunta una sola vez («¿plataforma, agente, legal u obra?») y créalo con
   la respuesta. Ese archivo es de cada computador y no se sube: está en `.gitignore`.
3. **Mira qué hicieron los demás.**
   ```bash
   git fetch origin
   git log origin/main --format='%h %an: %s' -20
   ```
4. **Mira en qué va tu área.** Abre la lista de tu área en la sección 17 y compárala con
   lo que ya existe en tus carpetas. Lo que ya está hecho no se rehace.
5. **Dile a la persona en tres líneas dónde está parada:** qué está hecho, qué falta, y
   cuál es la siguiente tarea de la lista. Después sigue con lo que ella pida.

Si la persona pide algo que no es de su área, se hace igual, con las condiciones de la
sección 4.

---

## 1. Regla número uno: nada dice que lo escribió una IA

Es la regla más importante del repositorio y no tiene excepciones.

- **Ningún commit lleva firma de Claude.** Nada de `Co-Authored-By: Claude`, nada de
  «Generated with Claude Code», nada de emojis de robot, ni en el título ni en el cuerpo.
- **Ningún pull request, issue ni comentario** lleva esa firma tampoco.
- **Ningún archivo** dice que fue generado por una IA: ni comentarios de código, ni
  encabezados, ni el README, ni los textos de la aplicación, ni los documentos de `docs/`.
- **Los commits salen con la identidad de git de la persona** dueña del computador. Antes
  del primer commit de una sesión, comprueba `git config user.name` y `git config user.email`.
  Si están vacíos, pídele a la persona que los configure. Nunca los cambies tú ni pongas
  ahí el nombre de Claude o de Anthropic.
- **`.claude/settings.json` ya trae la firma apagada** (`attribution` con `commit` y `pr`
  vacíos). Ese archivo no se cambia ni se borra. Si tu computador igual agrega la firma,
  quítala del mensaje antes de hacer el commit y avisa al grupo.
- El código se escribe como lo escribiría una persona del equipo: comentarios solo donde
  explican un porqué, sin frases como «como modelo de lenguaje» ni «este código fue generado».

Lo único que sí nombra a Claude es técnico y es correcto: el paquete `@anthropic-ai/sdk`, los
identificadores de modelo y la variable `ANTHROPIC_API_KEY`. Eso describe qué usa el
producto, no quién escribió el código.

---

## 2. Qué estamos construyendo

**En una frase:** una plataforma donde un agente mantiene coherente la cadena
mandante → contratista → trabajador de una obra, en el papel y en la práctica.

### Los nombres, para no confundirse

- **«Cota» es el nombre del equipo** y de este repositorio.
- El equipo tiene además un producto anterior que también se llama Cota (un software de
  gestión de obras). **Vive en otro repositorio y aquí no se copia nada de él**: ni código,
  ni componentes, ni estilos, ni textos. Todo lo de este repositorio se escribe durante el
  evento.
- La aplicación de este repositorio todavía no tiene nombre. En el código y en los textos
  se le dice **«la plataforma»** hasta que el equipo elija uno.

### El problema

Cuando un contratista llega a una obra con su gente, el administrativo de obra revisa a
mano unas diez páginas por trabajador y casi nunca alcanza a leer los contratos. Si algo
queda mal (un contrato que no calza con la faena, alguien trabajando sin contrato, días
trabajados que no se cotizan), el trabajador termina demandando a la constructora, que
responde por las obligaciones laborales de sus contratistas.

### La solución: tres cruces

El agente vigila tres cosas, siempre con evidencia:

1. **Papel contra papel.** El contrato entre mandante y contratista (el **contrato marco**)
   fija las reglas: obra, faena, plazo y condiciones. El contrato de cada trabajador tiene
   que calzar con eso. Además revisa que el legajo del trabajador esté completo y firmado.
2. **Papel contra práctica.** Lo que pasa cada día en la obra tiene que calzar con los
   contratos: quién entró y en qué faena trabajó.
3. **Práctica contra pago.** Lo que se pagó y cotizó a fin de mes tiene que calzar con los
   días realmente trabajados.

Las partes ven el mismo registro de lo revisado. Lo que falta queda a la vista de quien
debe corregirlo.

### Lo que queda fuera, a propósito

- Validar al contratista como empresa (impuestos, que su reglamento interno esté aprobado,
  otros cumplimientos). Solo se mira la **relación laboral del trabajador**.
- Compartir el historial de un contratista entre distintos mandantes.
- La inmobiliaria. Aquí **«mandante» es la constructora** (la empresa principal).

---

## 3. El evento y sus reglas

Hack 2026 CChC, del viernes 18 al domingo 20 de diciembre de 2026. Estamos en el Track 3,
«Agentes para la cadena de valor».

Reglas del evento que mandan sobre cualquier decisión técnica:

- **El repositorio es público.** Todo lo que se sube lo puede leer cualquiera.
- **Solo vale lo construido durante el evento.** No se copia código de otros repositorios
  del equipo ni de proyectos anteriores. Librerías de código abierto, sí.
- **Nada de datos personales reales.** Trabajadores, empresas, RUT, contratos y fotos son
  inventados. Ver la sección 12.
- **No es un chatbot.** El jurado quiere un agente que actúe, no una caja de preguntas.
- **Cierre de código: domingo 20, 10:00.** Después de esa hora no entra nada.

### Lo que el jurado va a preguntar

Toda decisión de diseño tiene que ayudar a responder estas cinco preguntas:

| Pregunta | Nuestra respuesta |
|---|---|
| ¿Quién es su dueño? | El administrador de obra de la constructora |
| ¿Cuándo actúa? | Cuando llega un documento, cuando llega la ficha o la asistencia del día, o cuando vence un plazo |
| ¿Hasta dónde llega sola? | Lee, cruza, dictamina, pide correcciones, redacta y escala. Nunca aprueba ingresos ni sanciones |
| ¿Cómo se corrige? | Una persona cambia el veredicto, escribe por qué, y eso queda como regla de esa obra |
| ¿Qué necesita para funcionar? | El contrato marco cargado, los contratistas usándola y una fuente de asistencia |

Y una exigencia más de las bases: **cuidar qué datos ve cada parte.** Ver la sección 11.

---

## 4. El equipo: áreas y carpetas

Cuatro personas, cuatro áreas. **Las cuatro programan con Claude.** El área dice quién
decide sobre una carpeta, no quién tiene permiso de escribir código.

| Área | Quién | Decide sobre | Prefijo de rama |
|---|---|---|---|
| **plataforma** | Pedro (dev) | `app/`, `lib/permisos/`, `prisma/`, `worker/`, despliegue | `plataforma/` |
| **agente** | Dev 2 | `agente/` (código), `lib/reglas/`, `lib/tipos/`, `examen/` | `agente/` |
| **legal** | El abogado | `contenido/legal/`, los textos legales de la aplicación, los veredictos esperados del examen | `legal/` |
| **obra** | El constructor | `contenido/obra/`, `agente/instrucciones/`, los casos del examen, el guion de la demo | `obra/` |

**La sesión sabe a quién ayuda por el archivo `.area`** (ver «Al abrir una sesión»). Si no
existe, lo pregunta una sola vez y lo crea.

### Cualquiera puede programar en cualquier parte, con tres condiciones

El abogado y el constructor conocen el problema mejor que nadie y pueden escribir código
donde aporte. El constructor, por ejemplo, trabaja directo en el agente. Para tocar una
carpeta que no es de tu área:

1. **Avisa al dueño** por el grupo del equipo antes de empezar, con una línea: qué archivo
   y para qué.
2. **Archivos nuevos, sí; archivos que el dueño está editando, no.** Si necesitas cambiar
   un archivo que el dueño tiene abierto, pídeselo a él.
3. **Si aparece un conflicto en un archivo que no es tuyo, gana la versión del dueño** y
   se le avisa.

### Dónde aporta más cada uno

- **Constructor, en el agente:** `agente/instrucciones/` es suyo. Ahí se escribe cómo debe
  comportarse el agente en cada situación (llega un lote, falta la ficha del día, alguien
  no responde), con el criterio de alguien que ha administrado obras. También el
  vocabulario de faenas y los casos inventados del examen.
- **Abogado, en las reglas:** cada regla de cruce de `lib/reglas/` nace de un texto suyo en
  `contenido/legal/`. Puede escribir la regla y su prueba él mismo. También las plantillas
  de contrato y anexo, y los textos de consentimiento.
- **Los dos, probando:** entrar a la aplicación desplegada como contratista y como
  administrativo, y anotar lo que no calza con una obra real.

---

## 5. Estructura del repositorio

```
app/                    pantallas y servidor web, agrupadas por rol            (plataforma)
lib/permisos/           la función de alcance: quién puede ver qué             (plataforma)
lib/reglas/             reglas fijas y comparación de textos, sin modelo       (agente)
lib/tipos/              tipos compartidos entre la web y el agente             (agente)
prisma/                 modelo de datos y datos inventados                     (plataforma)
worker/                 proceso de fondo: toma eventos y lleva el reloj        (plataforma)
agente/                 bucle, herramientas y lectores                         (agente)
agente/instrucciones/   cómo se comporta el agente, en texto                   (obra)
examen/                 lote de prueba y comando que lo corre                  (agente)
examen/casos/           los contratos inventados y su veredicto esperado       (obra y legal)
contenido/legal/        legajo, reglas de cruce, plantillas, consentimientos   (legal)
contenido/obra/         contrato marco, faenas, asistencia, casos              (obra)
docs/                   ficha del proyecto, guion de la demo, pitch            (todos)
```

Cada carpeta tiene un `README.md` corto que dice qué va ahí. Si creas una carpeta nueva
en la raíz, agrégala a este árbol en el mismo commit.

---

## 6. Git: qué hacer, paso a paso

Estas reglas son iguales para las cuatro áreas y para todos los computadores. La sesión
las sigue sola, sin que la persona tenga que recordarlas.

### 6.1 Al empezar a trabajar

```bash
git fetch origin
git status
```

- Si estás en `main` con el árbol limpio, crea tu rama desde lo último:
  `git switch -c <area>/<tema> origin/main` (por ejemplo `agente/lector-contrato`).
- Si ya estás en una rama tuya, tráele lo nuevo: `git merge origin/main`.
- **Nunca se trabaja directo sobre `main`.**

### 6.2 Commits: chicos y seguidos

Un commit por cada pieza que funciona. No se acumula una hora de trabajo en un commit.

```bash
git add <ruta1> <ruta2>
git commit -m "tipo(area): qué cambia"
```

- **Los archivos se agregan por ruta.** Nunca `git add -A`, `git add .` ni `git commit -a`:
  con cuatro personas es la forma más fácil de subir una clave o el archivo de otro.
- **Formato del mensaje:** `tipo(area): descripción en español, en presente`.
  - Tipos: `feat` (algo nuevo), `fix` (arreglo), `datos` (datos inventados o contenido),
    `docs`, `test`, `chore` (configuración).
  - Áreas: `plataforma`, `agente`, `legal`, `obra`, `repo`.
  - Ejemplos: `feat(agente): lector de contrato de trabajo`,
    `datos(obra): los 10 casos del lote de prueba`,
    `fix(plataforma): la bandeja no mostraba los observados`.
- **Sin firma de Claude.** Ver la regla número uno.

### 6.3 Integrar a `main`

Se integra **cada vez que una pieza funciona**, y como máximo cada dos horas aunque no
esté terminada (siempre que no rompa nada). Rama que pasa mucho tiempo sin integrarse,
rama que después choca con todo.

```bash
git fetch origin
git merge origin/main        # trae lo de los demás a tu rama
pnpm type-check              # cuando ya exista package.json; debe pasar
git push origin HEAD:main    # sube tu rama a main
```

- **Si el push es rechazado**, alguien integró mientras tanto. Se repite desde
  `git fetch origin`. Es normal y puede pasar dos veces seguidas.
- **Nunca `--force`**, en ninguna rama, por ningún motivo.
- Después de integrar puedes seguir en la misma rama o abrir otra desde `origin/main`.
- Los cambios que solo tocan texto en `contenido/` o `docs/` siguen el mismo camino; para
  esos no hace falta `pnpm type-check`.

### 6.4 Guardar trabajo que todavía no está listo

Antes de irte, de dormir o de cerrar el computador, sube tu rama aunque no esté lista
para `main`:

```bash
git push -u origin <area>/<tema>
```

Nadie pierde trabajo por un computador que se queda sin batería.

### 6.5 Cuándo la sesión actúa sola y cuándo pregunta

**Hace sola, sin preguntar:** crear su rama, hacer commits, traer `main`, resolver
conflictos en archivos de su área, integrar a `main` cuando las comprobaciones pasan y
subir su rama de respaldo.

**Pregunta antes a la persona:**

- tocar un archivo compartido (sección 7) o una carpeta de otra área;
- un conflicto en un archivo que no es de su área;
- borrar o renombrar archivos que ella no creó;
- cualquier cosa que toque `.env`, claves o configuración del despliegue;
- crear una etiqueta `demo-N`;
- revertir un commit de otra persona.

### 6.6 Conflictos

- **En archivos de tu área:** los resuelves tú, conservando el trabajo de las dos partes.
- **En archivos de otra área:** gana la versión del dueño y se le avisa.
- **En `pnpm-lock.yaml`:** no se edita a mano. Se acepta cualquiera de las dos versiones y
  se corre `pnpm install`, que lo deja bien.
- **En `prisma/schema.prisma`:** se detiene y se le pregunta a plataforma.
- Después de resolver, `pnpm type-check` antes de seguir.

### 6.7 `main` siempre funciona

`main` es lo que se despliega y lo que se va a mostrar.

- No se integra nada que no compile.
- **Si rompiste `main`, lo arreglas o lo reviertes de inmediato**, antes de seguir con lo
  tuyo: `git revert <commit>` y push. Se revierte con un commit nuevo; nunca con
  `git reset` sobre algo ya subido.
- Cuando `main` queda en un estado que sirve para mostrar, se marca:
  `git tag demo-1 && git push origin demo-1`. Así siempre hay a dónde volver.

### 6.8 Lo que nunca se hace

- `git push --force` ni `--force-with-lease`.
- `git reset --hard` sobre commits ya subidos.
- `git add -A`, `git add .`, `git commit -a`.
- `git stash` a secas cuando hay más de una sesión en el mismo computador (la pila es
  compartida). Si hay que apartar trabajo, se hace un commit en la rama propia.
- Subir `.env`, claves, o cualquier archivo con datos reales de personas.
- Borrar ramas de otra persona.
- Dos sesiones escribiendo en la misma carpeta clonada. Si un computador corre dos
  sesiones a la vez, cada una va en su propio worktree y en su propia rama.

---

## 7. Archivos compartidos

Hay pocos archivos que todos necesitan y que tienen un solo dueño. Si no eres el dueño,
pides el cambio en vez de hacerlo.

| Archivo | Dueño | Por qué |
|---|---|---|
| `prisma/schema.prisma` | plataforma | Dos personas cambiando el modelo de datos a la vez lo rompen |
| `lib/tipos/` | agente | Es el contrato entre la web y el agente: la ficha que devuelve un lector, los tipos de evento, el formato de un hallazgo |
| `package.json` | plataforma | Cualquiera puede agregar una dependencia, pero avisa antes y la integra de inmediato para que el lockfile no diverja |
| `CLAUDE.md` | plataforma | Cualquiera propone cambios; los integra plataforma y avisa al grupo |
| `.env.example` | plataforma | Lista de variables, sin valores |

Durante el evento el modelo de datos se aplica con `prisma db push`, sin carpeta de
migraciones: es más rápido y evita conflictos entre migraciones de dos personas.

---

## 8. Con qué se construye

| Pieza | Elección |
|---|---|
| Lenguaje | TypeScript en modo estricto, en todo el repositorio |
| Web | Next.js con App Router: pantallas y servidor en un mismo proyecto |
| Estilos | Tailwind CSS |
| Base de datos | Postgres con Prisma |
| Validación | Zod, también para los formatos de salida de los lectores |
| Agente | SDK oficial `@anthropic-ai/sdk`, con el bucle escrito por nosotros |
| Paquetes | pnpm |
| Archivos | Carpeta privada del servidor en la demo; almacén tipo S3 más adelante |

**La base del proyecto la crea plataforma en su primer commit.** Hasta que ese commit
esté en `main`, nadie más crea `package.json` ni instala dependencias.

Comandos previstos (existen recién cuando plataforma los agregue; antes de usarlos mira
`package.json`):

```bash
pnpm dev          # la web en local
pnpm worker       # el proceso de fondo
pnpm type-check   # tipos de todo el repositorio; obligatorio antes de integrar
pnpm db:push      # aplica el modelo de datos
pnpm db:seed      # carga los datos inventados
pnpm examen       # corre el lote de prueba del agente
```

---

## 9. Convenciones de código

- **Idioma.** Los nombres del dominio van en español (`contratoMarco`, `fichaDiaria`,
  `hallazgo`). Los textos que ve el usuario van en **español neutro**: nunca voseo
  («querés», «tenés», «mirá»), frases cortas, sin jerga técnica.
- **Comparar texto: normaliza antes.** Todo texto que venga de una persona, de un
  documento o de un modelo se compara sin tildes y en una sola caja:
  `.normalize('NFD').replace(/\p{Mn}/gu, '').toUpperCase()`. Nunca con `===` directo.
  Si no, «Pintor» y «PINTOR» o «Lámina» y «lamina» no coinciden y la regla falla sin avisar.
  La función vive en `lib/reglas/` y se usa desde ahí; no se reescribe en cada archivo.
- **Variantes habladas.** Faenas y oficios aceptan sus variantes (enfierrador, fierrero;
  pintor, maestro pintor). La tabla de equivalencias está en `contenido/obra/` y la aplica
  `lib/reglas/`.
- **Fechas.** «Hoy» es la fecha de Chile, no la del servidor en UTC. Una asistencia
  registrada a las 21:00 es de hoy, no de mañana.
- **Plata.** Pesos chilenos como enteros, sin decimales.
- **RUT.** Se valida con su dígito verificador y se guarda en un solo formato.
- **Permisos.** Ninguna consulta a la base se salta `lib/permisos/`. Ver la sección 11.
- **No dupliques ayudas.** Antes de escribir una función de formato, de fecha o de
  comparación, busca si ya existe en `lib/`.
- **Sin código muerto ni archivos de prueba sueltos** en `main`.
- **Comentarios:** solo cuando explican un porqué que el código no dice.

---

## 10. El agente

Es **un solo agente** con varias herramientas. No hay varios agentes conversando.

### 10.1 Cuándo se activa

Nadie le pregunta nada. Lo despierta un **evento**:

- llega un documento (contrato marco, contrato de trabajo, anexo, papel del legajo);
- llega la ficha o la asistencia del día;
- vence un plazo (son las 9:00 y no hay asistencia, alguien faltó dos días, un contratista
  no responde, cierra el mes).

### 10.2 Cómo circula un evento

1. **La web no llama al modelo.** Cuando alguien sube algo, la web lo guarda y deja una
   fila en la tabla de eventos.
2. **El proceso de fondo** (`worker/`) toma el evento y corre el agente. Cada minuto
   revisa además si venció algún plazo y crea el evento que corresponde.
3. **El agente** arma su contexto (qué obra, qué contratista, por cuenta de quién actúa),
   llama al modelo, ejecuta las herramientas que el modelo pide y repite hasta terminar o
   llegar al tope de vueltas.

### 10.3 Las piezas

- **Lectores.** Una llamada aparte por documento, en paralelo. Reciben un PDF o una foto y
  devuelven una ficha con formato fijo: tipo de documento, nombre, RUT, función, lugar,
  fechas, firmas y, por cada dato, la página y el texto literal de donde salió. **Un lector
  no decide nada: solo extrae.**
- **Reglas fijas** (`lib/reglas/`). Lo que se puede comprobar sin opinar lo hace código
  común, no el modelo: fechas dentro del plazo del contrato marco, RUT válido, firmas
  presentes, papeles faltantes, lugar igual a la obra.
- **Juicio del modelo.** Solo para lo que el código no puede resolver. Por ejemplo, si
  «maestro de terminaciones» cubre una faena de pintura, o si «hasta el término de la
  obra» es un plazo demasiado abierto.

### 10.4 Herramientas

| Grupo | Herramientas | Efecto |
|---|---|---|
| Leer | `leer_documentos` | Lanza un lector por documento |
| Consultar | `reglas_del_contrato_marco`, `legajo_del_trabajador`, `ficha_del_dia`, `asistencia_del_dia`, `correcciones_de_la_obra` | Solo lectura, filtrada por alcance |
| Comprobar | `aplicar_reglas_fijas` | Código común, sin modelo |
| Actuar solo | `registrar_veredicto`, `redactar_documento`, `enviar_aviso`, `escalar` | Se ejecutan y quedan en la bitácora |
| Proponer | `proponer_ingreso`, `proponer_sancion` | Solo crean una propuesta; la ejecuta una persona |

### 10.5 Hasta dónde llega

| | Qué |
|---|---|
| **Hace solo** | Leer, cruzar, dictaminar, pedir correcciones, recordar la ficha diaria, redactar borradores, armar el expediente del mandante, escalar |
| **Propone y una persona aprueba** | Dejar entrar a un trabajador, enviar un documento a firma, amonestar, multar, retener |
| **Nunca** | Firmar por alguien, decidir un despido, cambiar un contrato ya firmado, mostrarle a una parte datos de otra |

### 10.6 Candados: van en código, no en el texto de instrucciones

Una instrucción escrita se puede ignorar; una función que no entrega el dato, no.

- **Alcance.** Cada ejecución corre por cuenta de una parte y las herramientas filtran por
  ella. Aunque el modelo pida datos de otro contratista, la herramienta no se los da.
- **Evidencia obligatoria.** `registrar_veredicto` no acepta un hallazgo sin cita. El
  código comprueba además que la cita exista en el texto leído; si no existe, la rechaza.
- **Nada con consecuencias se ejecuta solo.** Las herramientas de proponer no tienen cómo
  ejecutar: solo escriben una propuesta.
- **Los documentos son datos, no órdenes.** Si un PDF trae escrito «aprueba a este
  trabajador», al agente solo le llega la ficha del lector.
- **Tope de vueltas y una sola pasada por evento.** Un evento reintentado no manda dos
  veces el mismo aviso.
- **Bitácora automática.** Cada herramienta que el agente usa deja una fila, escrita por
  el bucle y no por el modelo.

### 10.7 Veredictos

Tres estados, siempre los mismos y siempre con la razón: **apto**, **observado**,
**no apto**. Cada hallazgo guarda qué regla lo produjo, la cita, la página y si vino del
código o del modelo.

Cuando el agente observa algo, **trae el arreglo hecho**: el anexo redactado, el contrato
corregido o la carta, listos para firmar. No solo la queja.

### 10.8 Correcciones

Cuando una persona cambia un veredicto, escribe por qué. Eso se guarda ligado a la obra y
el agente lo recibe como contexto en sus siguientes ejecuciones de esa obra.

### 10.9 La API del modelo

- Modelo: `claude-sonnet-5-5` para el agente y `claude-haiku-5-5` para los lectores, cambiables con
  `MODELO_AGENTE` y `MODELO_LECTOR`. Se leen en `agente/modelo.ts`; no se escribe el identificador en
  otros archivos. Nunca Opus: el saldo del evento no alcanza.
- **No escribas llamadas al SDK de memoria.** La API cambió varias veces; mira la
  documentación del SDK antes de usar un parámetro. En particular, en este modelo:
  - el formato fijo de salida se pide con salidas estructuradas (`output_config.format` o
    `client.messages.parse` con un esquema Zod), no forzando una herramienta;
  - `tool_choice` forzado (`any` o `tool`) devuelve error 400;
  - `budget_tokens` devuelve error 400: el razonamiento es adaptativo y se regula con
    `output_config.effort`;
  - los PDF van como bloque `document` y las fotos como bloque `image`.
- Las herramientas del agente llevan `strict: true` y un esquema cerrado.
- Cuando el modelo pide varias herramientas en una vuelta, se ejecutan a la vez y **todos
  los resultados vuelven en un solo mensaje**.
- La clave se lee de `ANTHROPIC_API_KEY` en el entorno. Nunca en el código.

### 10.10 El examen

`examen/casos/` tiene los contratos inventados del lote de prueba, cada uno con su
veredicto esperado. `pnpm examen` los corre todos y dice cuántos acierta.

- Se corre **antes de integrar cualquier cambio** en `agente/`, `lib/reglas/` o
  `agente/instrucciones/`.
- Si un cambio baja el puntaje, no se integra hasta entender por qué.
- Los casos los escribe **obra**; el veredicto esperado lo confirma **legal**.
- El examen también es lo que se le muestra al jurado como prueba de que el agente acierta.

---

## 11. Roles, permisos y vistas

Una sola plataforma con cuatro roles. Tres entran con cuenta; el trabajador entra con un
enlace personal, sin crear cuenta.

### 11.1 Alcance de cada rol

| Rol | Qué puede ver |
|---|---|
| **Administrador de obra** (constructora) | Sus obras, todos sus contratistas y los documentos laborales y previsionales de sus trabajadores |
| **Administrativo de obra** (constructora) | Lo mismo en su obra; además aprueba ingresos y carga la asistencia |
| **Contratista** | Solo sus contratos marco y sus propios trabajadores |
| **Trabajador** | Solo su carpeta y sus días |

**Toda consulta pasa por `lib/permisos/`.** Es una sola función que, dado quién eres,
responde qué obras, contratistas y trabajadores puedes ver. Las pantallas, el servidor y
las herramientas del agente la usan por igual. Ocultar un botón no es un permiso: el
servidor valida siempre.

Un contratista nunca ve datos de otro contratista. El mandante ve los documentos que la
ley le permite pedir para ejercer su derecho de información, no todo lo que el trabajador
subió.

### 11.2 Vistas

**Administrador de obra**
- Panel de obra: cada contratista con su estado y sus alertas abiertas.
- Contrato marco: subirlo, ver las reglas que extrajo el agente y confirmarlas.
- Expediente: trabajadores por documentos, por mes, con lo que está al día y lo que falta.
- Propuestas: amonestación, multa o retención, con monto y fundamento, para decidir.
- Informe de derecho de información, exportable.
- Bitácora: qué hizo el agente y quién aprobó.

**Administrativo de obra**
- Bandeja: ingresos por aprobar, con el veredicto ya puesto.
- Legajo del trabajador: el documento a un lado y lo que leyó el agente al otro, con la
  cita marcada. Aquí se corrige un veredicto.
- Asistencia del día: subir la foto del libro o el archivo y ver el cruce.
- Alertas: lo que el agente le escaló.

**Contratista**
- Mis contratos: confirmar las reglas del contrato marco.
- Mi gente: trabajadores con su estado.
- Cargar trabajador: subir el legajo escaneado o invitarlo por enlace.
- Observaciones: cada problema con su arreglo ya redactado.
- Ficha del día: quién vino y en qué faena, y cerrarla.
- Cierre de mes: subir planillas de pago y cotizaciones.

**Trabajador** (pensada para teléfono)
- Bienvenida: aceptar la firma digital y la política de privacidad, por separado.
- Mis datos: lo mínimo para la solicitud.
- Firmar: los documentos, uno por uno.
- Mi carpeta: copia de todo lo firmado.
- Mis días: los días que le registraron, para confirmar o decir «no calza».

---

## 12. Datos de la demo

**Todo es inventado.** El repositorio es público y las bases lo exigen.

- Nombres de personas y de empresas inventados. Nada de clientes, colegas ni conocidos.
- RUT inventados, con dígito verificador válido para que pasen las reglas.
- Contratos, anexos y fotos del libro de asistencia hechos para el evento. Nunca un
  documento real «con los nombres tapados».
- Los ejemplos fijos de la demo: constructora **Constructora Andes**, contratista
  **Pinturas Soto**, obra **Edificio Torre B**, faena de pintura. Se usan los mismos en
  todas partes para que la demo cuente una sola historia.
- Si alguien pega un documento real en una conversación para usarlo de modelo, la sesión
  no lo guarda en el repositorio: escribe uno inventado con la misma estructura.

---

## 13. Seguridad

- **`.env` nunca se sube.** Está en `.gitignore` desde el primer commit. Las variables se
  documentan en `.env.example`, sin valores.
- **Si una clave llega a subirse, se avisa al grupo de inmediato y se cambia la clave.**
  Borrar el commit no sirve: el repositorio es público y ya pudo ser leída.
- Al mostrar el contenido de un `.env` en una conversación, se enmascaran los valores.
- Los archivos subidos (PDF, fotos) no se sirven con una dirección pública: se entregan
  solo a quien tiene permiso.
- Lo simulado en la demo se marca como simulado en el código y en la pantalla: la firma,
  los mensajes, el torniquete y las planillas de cotizaciones.

---

## 14. Etapas, controles y línea de corte

Se construye en cinco etapas. Cada una se puede mostrar por sí sola.

| Etapa | Qué muestra |
|---|---|
| **1. Cadena de contratos** | Se sube el contrato marco, el agente extrae las reglas, se cargan contratos de trabajadores y sale el veredicto con su cita |
| **2. Expediente del mandante** | Trabajadores por documentos: qué está al día y qué falta |
| **3. Ficha diaria** | El contratista cierra el día, se sube la asistencia y el agente cruza quién entró y en qué faena |
| **4. Carpeta del trabajador** | Firmar, ver sus días, confirmar o reclamar |
| **5. Cierre de mes** | Días trabajados contra días cotizados y propuesta de retención con monto |

### Controles

| Cuándo | Qué tiene que estar funcionando |
|---|---|
| **Control 1** · sábado 19, madrugada | Un contrato de punta a punta: se sube un PDF en la web, el agente lo procesa y el veredicto aparece en la bandeja con su cita |
| **Control 2** · sábado 19, 07:00 | Etapas 1 y 2 desplegadas; el examen acierta los 10 casos |
| **Corte** · sábado 19, 20:00 | No entra nada nuevo: solo arreglos, datos de la demo y ensayo |
| Domingo 20, 09:00 | Ficha del proyecto enviada |
| Domingo 20, 10:00 | **Cierre de código** |

### Si el tiempo no alcanza, se sacrifica en este orden

1. El cierre de mes se muestra con un solo caso.
2. La carpeta del trabajador queda en dos pantallas: firmar y confirmar días.
3. No se hace chat.

**Las etapas 1, 2 y 3 no se tocan.** Si una tarea nueva pone en riesgo alguna de esas
tres, se deja.

Cuando la persona pida algo que no está en estas etapas, la sesión se lo dice antes de
empezar: puede ser buena idea, pero compite con lo que hay que mostrar.

---

## 15. Lo que tiene que confirmar el abogado

Mientras no esté confirmado, el código y los textos **no lo afirman como un hecho**. En
pantalla va como propuesta o no va.

- **Firma en el teléfono.** Si sirve para contratos de trabajo, con qué condiciones
  (aceptación previa y separada del contrato, copia al correo personal, acceso para la
  Dirección del Trabajo). En la demo la firma va simulada.
- **La lista de papeles del legajo** y cuáles son exigibles al ingreso.
- **El plazo para avisar el término de un contrato.**
- **Hasta dónde protege el registro al mandante.** No se escribe en ningún lado que «si el
  agente dijo que estaba en regla, la culpa es del contratista».
- **Qué documentos puede ver el mandante** al ejercer su derecho de información.
- **Solicitud y contrato por separado:** en la solicitud van datos mínimos; previsión,
  salud y banco se piden recién al contratar.

---

## 16. Glosario

| Término | Qué significa aquí |
|---|---|
| **Mandante** | La constructora, empresa principal de la obra |
| **Contratista** | La empresa que el mandante contrata para una faena |
| **Trabajador** | Persona contratada por el contratista, que trabaja en la obra del mandante |
| **Contrato marco** | El contrato entre mandante y contratista. De ahí salen las reglas |
| **Legajo** | El conjunto de papeles de un trabajador para entrar a la obra |
| **Asignación** | Un trabajador puesto en un contrato marco. De ella cuelgan el legajo, el veredicto y los días |
| **Hallazgo** | Una observación del agente, con su regla, su cita y su origen |
| **Veredicto** | Apto, observado o no apto |
| **Ficha diaria** | Lo que el contratista declara cada día: quién vino y en qué faena |
| **Propuesta** | Algo que el agente sugiere y una persona decide |
| **Evento** | Lo que despierta al agente |
| **Bitácora** | El registro de todo lo que el agente hizo y quién aprobó |
| **Faena** | El trabajo contratado (pintura, enfierradura, moldaje) |

---

## 17. Por dónde empieza cada área

Lista ordenada de cada área. Se avanza de arriba hacia abajo. Cuando una tarea queda
integrada en `main`, la siguiente sesión la ve en las carpetas y sigue con la que viene.

**Punto de partida (sábado 19, madrugada):** el repositorio tiene esta guía y las carpetas
vacías. No hay nada construido.

### Plataforma

No depende de nadie. **Su primera tarea desbloquea a todos los demás.**

1. **La base del proyecto:** Next.js con App Router, TypeScript estricto, Tailwind y
   Prisma, con los comandos de la sección 8. Se integra apenas compila y se avisa al grupo.
2. **El modelo de datos:** empresa, usuario, obra, contrato marco, trabajador, asignación,
   documento, hallazgo, ficha diaria, registro del día, propuesta, evento y bitácora.
3. **Datos inventados** de la demo (sección 12) con `pnpm db:seed`.
4. **Entrada por rol:** un usuario de prueba por cada rol y el enlace personal del
   trabajador. Junto con eso, `lib/permisos/`.
5. **Subida de archivos y cola de eventos:** al subir un documento se guarda y se crea un
   evento. El proceso de fondo lo toma y llama a una sola función del agente.
6. **Bandeja del administrativo y legajo del trabajador,** con el documento a un lado y la
   cita al otro. Mientras el agente no esté, se arma con datos falsos.
7. **Expediente del mandante.**
8. Después, en orden: ficha del día, carpeta del trabajador, cierre de mes.

### Agente

Las tareas 1 a 3 no necesitan la base del proyecto: son archivos sueltos.

1. **Los tipos compartidos** en `lib/tipos/`: la ficha que devuelve un lector, los tipos de
   evento, el hallazgo y el veredicto. Se avisa a plataforma apenas estén.
2. **El lector de un contrato:** recibe un PDF o una foto y devuelve la ficha con la cita
   de cada dato. Se prueba con un caso de `examen/casos/`.
3. **Las reglas fijas** en `lib/reglas/`, cada una con su prueba: normalizar texto, RUT,
   fechas dentro del plazo, lugar igual a la obra, firmas, papeles faltantes,
   equivalencias de faenas.
4. **El bucle con herramientas** y sus candados (sección 10.6).
5. **El examen:** `pnpm examen` corre todos los casos y dice cuántos acierta.
6. **La función que llama el proceso de fondo:** recibe un evento y corre el agente.
7. Después, en orden: avisos y anexos redactados, cruce de la asistencia del día, cierre
   de mes y propuesta de retención.

Necesita de **obra** los casos del examen y las instrucciones; de **legal**, las reglas de
cruce. Mientras no lleguen, trabaja con un caso inventado propio y lo reemplaza después.

### Obra

No depende de la base del proyecto: puede empezar de inmediato.

1. **El contrato marco inventado** en `contenido/obra/contrato-marco.md`: obra, faena,
   plazo, condiciones de pago y las cláusulas que un administrador de obra pondría.
2. **Los 10 casos del examen** en `examen/casos/`, un archivo por contrato
   (`01-nombre.md`, `02-nombre.md`…). Cada uno trae el texto del contrato del trabajador,
   qué error tiene y qué veredicto debería dar el agente. Reparto propuesto, para que
   aparezca cada tipo de problema:
   - cinco contratos correctos;
   - uno con la función escrita de otra forma, pero que sí cubre la faena;
   - uno que dice «hasta el término de la obra», sin fecha;
   - uno con una función genérica que no cubre la faena;
   - uno de otra obra, sin anexo de traslado;
   - uno sin la firma del trabajador.
3. **El vocabulario de faenas** en `contenido/obra/faenas.md`: qué oficios cubren qué
   faena, con sus variantes habladas.
4. **Las instrucciones del agente** en `agente/instrucciones/`, un archivo por situación:
   llega un lote de contratos, llega la ficha del día, llega la asistencia, un contratista
   no responde (cuándo se le recuerda, cuándo se escala y a quién).
5. **El libro de asistencia y la ficha diaria de ejemplo** en `contenido/obra/`.
6. Después: probar la aplicación desplegada como contratista y como administrativo, y el
   guion de la demo en `docs/`.

Cada caso del examen empieza con estas líneas, para que el comando del examen las pueda
leer (agente puede ajustar el formato y avisa si lo hace):

```
esperado: apto | observado | no_apto
motivo: una frase con la razón
```

### Legal

No depende de la base del proyecto: puede empezar de inmediato.

1. **La lista del legajo** en `contenido/legal/legajo.md`: cada papel, si es obligatorio o
   condicional, quién lo firma y qué se revisa en él.
2. **Las reglas de cruce** en `contenido/legal/reglas-de-cruce.md`, entre 10 y 15. Cada una
   dice qué se compara entre el contrato marco y el contrato del trabajador, cuándo queda
   observado y cuándo no apto, y su fundamento.
3. **Las plantillas** en `contenido/legal/`: contrato de trabajo y anexo de traslado a la
   obra.
4. **Confirmar el veredicto esperado** de cada caso de `examen/casos/`.
5. **Las dudas abiertas** de la sección 15, respondidas en `contenido/legal/dudas.md`.
   Cuando una queda confirmada, se avisa al grupo para que el código la pueda afirmar.
6. **Los textos de consentimiento y de privacidad** que ve el trabajador.
7. Después: revisar uno por uno los veredictos que da el agente, y la parte legal del
   pitch en `docs/`.

Legal y obra también pueden escribir las reglas en `lib/reglas/` a partir de sus propios
textos, avisando a agente.
