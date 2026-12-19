# app/

Pantallas y servidor web, agrupadas por rol: administrador, administrativo, contratista y trabajador.

**Área dueña:** plataforma.

La web no llama al modelo. Cuando alguien sube algo, lo guarda y deja un evento para el proceso de fondo.

## Cómo se entra

- `/entrar`: se elige un usuario de prueba, sin contraseña. Es una entrada de demostración
  y así se dice en pantalla.
- `/t/<código>`: el enlace personal de un trabajador. Lo deja en su carpeta sin crear cuenta.

Cada rol tiene su carpeta (`administrador/`, `administrativo/`, `contratista/`,
`trabajador/`). Toda pantalla y toda acción empieza con `exigirUsuario(rol)` o
`exigirTrabajador()` de `lib/sesion` y consulta la base con el filtro de `lib/permisos`.
Lo que comparten las pantallas está en `_ui/`.

## Cómo se sube un documento

- `/contratista/cargar`: el contratista carga un trabajador con su legajo, o agrega
  documentos a uno que ya tiene.
- `/administrador/contrato-marco/<id>`: el administrador sube el contrato marco.

Las dos guardan los archivos con `lib/documentos.ts`, crean las filas de `Documento` y
dejan un evento con `lib/eventos.ts`. El formato se reconoce por el contenido del archivo.

Los archivos subidos no tienen dirección pública. Salen solo por `/documentos/<id>`, que
los entrega a quien tiene ese documento en su alcance.

## El inicio, el legajo y el agente

- `/administrador`, `/administrativo` y `/contratista`: el inicio de cada rol, un tablero.
  Dice cuántos pueden entrar hoy (con una barra que reparte a todos por estado), qué
  necesita atención y a quién le toca, y cómo va cada contratista. La constructora ve al
  lado lo último que hizo el agente; el contratista, los avisos que el agente le escribió.
- `/trabajadores`: la lista completa, para los tres roles con cuenta, agrupada por lo que
  su estado significa para entrar a la obra. Cada fila dice qué falta y qué arreglo hay.
- `/agente`: todo lo que hizo el agente y lo que decidió cada persona, sacado de la
  bitácora. Solo para la constructora.
- `/legajo/<asignación>`: el legajo de un trabajador, para los tres roles con cuenta. A un
  lado el documento y al otro lo que leyó el agente. Al elegir una cita, su texto queda
  marcado en el documento; lo elegido viaja en la dirección (`?doc=` y `?cita=`).

En el legajo, el administrativo aprueba o rechaza el ingreso (solo se aprueba a alguien
con veredicto apto) y cualquiera de la constructora puede corregir el veredicto
escribiendo por qué. Esa corrección se guarda en `Correccion`, ligada a la obra, y es lo
que el agente lee después como criterio. El contratista ve lo mismo sin poder decidir.

## El expediente del mandante

- `/expediente`: lleva al expediente de la obra (si hay más de una, las lista). Se llega
  desde el inicio con «Por documento»; no tiene entrada propia en el menú.
- `/expediente/<obra>`: por cada contratista, sus trabajadores y, por trabajador, cómo está
  cada documento pedido: al día, falta, sin firma, con observación o en revisión.

Los datos salen de `expedienteDeObra(ver, obraId)` en `lib/expediente/`, ya filtrados por
alcance. Las columnas son el contrato de trabajo y los papeles de `PAPELES_EXIGIDOS`.

## El diseño de las pantallas

Todo lo que comparten las pantallas vive en `_ui/` y se escribe aquí; no viene de otro
proyecto.

- **Colores, letra y radios:** `globals.css`. Los valores crudos se nombran por su uso
  (`bg-superficie`, `text-texto-suave`, `border-borde`, `text-primario`, `bg-bien`, `bg-ojo`,
  `bg-mal`) y las pantallas usan solo esos nombres, así un cambio de color se hace en un
  solo lugar. La plataforma se ve siempre en modo día. Hay un color de marca, para la acción
  principal, los enlaces y lo que está elegido. Verde, ámbar y rojo son estados, nunca
  adorno. Tamaños de letra: `text-13`, `15`, `16`, `19`, `22`, `28` y `34`.
- **El marco:** `Marco` pone el menú lateral (plegable; cajón en teléfono) y la superficie
  de trabajo. Las secciones del menú salen de `DESTINOS` en `Marco.tsx`: una página nueva se
  agrega ahí. El trabajador ve una columna para teléfono, sin menú.
- **El orden de toda pantalla** (`Pagina.tsx`): `Encabezado` con el título, una frase que
  dice cómo está lo que se mira y las acciones a la derecha, con una sola acción principal;
  `Pildoras` para filtrar, con el filtro en la dirección; y después el trabajo. `Vacio`
  cuando no hay nada todavía. `Resumen` y `Cifras` se usan solo donde dicen algo que la
  lista no dice: lo mismo no se cuenta dos veces en una pantalla.
- **La gente se ordena por consecuencia** (`consecuencia.ts`, `Gente.tsx`): «No pueden
  entrar», «Les falta algo para entrar», «Listos para entrar». Cada grupo dice qué sigue y
  a quién le toca; cada fila, qué falta y qué arreglo hay. Es la misma lista para los tres
  roles: cambia qué grupo va primero. El expediente es otra vista de esa lista (`Vistas`),
  no una sección del menú.
- **El inicio es un tablero** (`Tablero.tsx`, `Barra.tsx`): primero el número que importa,
  después las alertas. Una alerta junta a todos los que están en lo mismo, dice qué falla
  y a quién le toca, y lleva a la lista ya filtrada. Lo que no pide nada de nadie no es
  alerta. La barra usa los colores de estado y siempre va con su leyenda.
  Las primeras alertas son las del día (`estadoDelDiaPorContrato`): la ficha que el
  contratista no ha cerrado y la asistencia que no se ha subido.
- **El agente a la vista** (`Actividad.tsx`): la bitácora se cuenta en frases. Las filas
  de una misma vuelta del agente se juntan en un hecho con su resumen y sus pasos. El
  inicio muestra lo último y `/agente` lo muestra todo. El contratista no ve la bitácora:
  ve los avisos que el agente le escribió.
- **Estados:** un punto y la palabra (`Estado`, `Veredicto`), sin etiquetas de color.
- **Botones y campos:** las clases de `estilos.ts` (`boton`, `enlace`, `campo`, `rotulo`,
  `archivo`). Los diálogos son `Dialogo`; lo que se confirma o se explica va ahí.
- **Las listas** son rejillas de columnas alineadas que, en pantallas angostas, se apilan
  por fila. Se miden con el ancho del contenedor (`@3xl:`), no con el de la ventana.
- **El documento** se muestra como una hoja, en letra con remates: es lo único que no usa
  la letra de la interfaz.

Librerías: `@base-ui/react` (diálogo, cajón del menú, rótulos flotantes), `motion` (el
indicador que se desliza entre filtros) y `lucide-react` (íconos).

## La ficha y la asistencia del día

Etapa 3: lo que pasa cada día en la obra contra los contratos.

- `/contratista/ficha` — el contratista marca quién vino y en qué trabajó, y cierra la ficha
  (`cerrarFicha`). Una ficha cerrada no se vuelve a abrir. Después muestra el cruce de su gente.
- `/asistencia` — la constructora ve el día de la obra. El administrativo sube la foto del libro
  de un contratista o el archivo de toda la obra (`subirAsistencia`).
- Las dos acciones solo guardan y dejan un evento (`ficha_diaria_recibida`,
  `asistencia_recibida`): quien lee la hoja, la cruza con la ficha y deja los hallazgos es el
  agente.
- Los datos salen de `lib/dia/`: `fichaDelDia(ver, fecha, contratoMarcoId?)` y
  `asistenciaDelDia(ver, fecha, obraId?)`. Cada persona trae su estado (`calza`,
  `solo_en_ficha`, `solo_en_asistencia`, `esperando_asistencia`, `esperando_ficha`, `no_vino`)
  y las observaciones abiertas del agente. El estado se calcula en `lib/dia/cruce.ts`, sin base.
- Las dos páginas aceptan `?fecha=AAAA-MM-DD` (hoy en Chile si falta o es un día futuro) y
  `?falla=` con un código de `lib/dia/fallas.ts`.
- Un contratista ve solo su gente y su propio libro. La hoja de toda la obra no la puede abrir.
- Reglas de `cerrarFicha`: no acepta un día fuera del plazo del contrato marco
  (`fuera_de_plazo`); cerrar sin nadie marcado pide confirmarlo con el campo `sinNadie=si`
  (`sin_nadie`); de dos envíos a la vez solo uno cierra y deja evento (`ya_cerrada`).
- Mientras la ficha está abierta, `fichaDelDia` no entrega la asistencia ni las observaciones
  de ese día: el contratista declara sin ver lo que marcó el control de acceso. También dice
  `esHoy`, `seTrabaja` (si la obra abre ese día) y `enPlazo`.
- En pantalla: la ficha abierta muestra primero a quienes tienen el ingreso aprobado y pliega al
  resto. Se marca con un toque por persona (`Marcar.tsx`) y por ahora no pide la faena: la
  acción la guarda vacía. La asistencia ofrece a la vista sus tres orígenes: foto del libro,
  archivo del control de acceso y conexión con el sistema de la obra (esta última no está
  hecha y la pantalla lo dice). El cruce (`Personas.tsx`) ordena primero lo que no calza y no repite la observación
  del agente cuando dice lo mismo que el estado. El día se elige en el encabezado (`Dia.tsx`) y
  la asistencia se sube desde un diálogo.

## Sanciones y avisos

- `/propuestas` («Sanciones», los tres roles con cuenta): lo que espera una decisión, con su
  fundamento y su cálculo; lo ya decidido; y por contratista, lo que acumula (avisos,
  amonestaciones, multas, retenciones). Aprobar y rechazar pasan por un diálogo. El contratista
  ve solo las aprobadas. El inicio de la constructora avisa cuando hay alguna sin decidir.
- `decidirSancion(propuestaId, "aprobada" | "rechazada", formData)` en `app/propuestas/acciones.ts`:
  solo el administrador de obra, sobre una amonestación, multa o retención pendiente. Rechazar
  pide `motivo` (15 letras o más). El campo `volver` dice a qué dirección de la plataforma se
  vuelve; los errores llegan como `?falla=` con un código de `app/propuestas/fallas.ts`.
- `marcarAvisoLeido(avisoId)` en `app/avisos/acciones.ts`: lo marca alguien de la empresa a la
  que va dirigido el aviso.
- `estadoDelDiaPorContrato(ver, fecha?)` en `lib/dia`: por contrato marco, si la ficha está
  cerrada y si ya se subió la asistencia. `seTrabaja` dice si la obra abre ese día según el
  horario y las fechas del contrato marco y los feriados (`abreLaObra`, en `lib/dia/trabajo.ts`);
  `seEspera` es falso en un día sin trabajo o cuando nadie tiene ingreso aprobado.

## El cierre de mes

- `/contratista/cierre?contrato=&periodo=AAAA-MM`: el contratista entrega el certificado F30-1 y
  las planillas. Acción `enviarCierre` en `app/contratista/cierre/acciones.ts`, con los campos
  `contratoMarcoId`, `periodo` y un archivo por papel (`f30`, `cotizaciones`, `pagos`). Solo
  guarda los archivos y deja el evento `cierre_de_mes_recibido`; el cruce lo hace el agente.
- `/cierre?contrato=&periodo=`: lo mismo visto por la constructora, con la retención que
  propuso el agente. El administrador de obra la decide con `decidirSancion`.
- Los datos salen de `cierreDelMes(ver, periodo, contratoMarcoId?)` en `lib/mes`: papeles,
  días trabajados, cotizados y pagados por trabajador, lo que no calza y las retenciones del mes.
  El contratista ve una retención recién cuando alguien la aprobó.
- `app/cierre/Mes.tsx` y `Periodo.tsx` son las piezas que comparten las dos páginas.
- La carga de datos trae la asistencia de noviembre de 2026 (`prisma/noviembre.ts`), que es
  contra lo que se cruzan las planillas.

