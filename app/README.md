# app/

Pantallas y servidor web, agrupadas por rol: administrador, administrativo, contratista y trabajador.

**Área dueña:** plataforma.

La web no llama al modelo. Cuando alguien sube algo, lo guarda y deja un evento para el proceso de fondo.

## Cómo se entra

- `/entrar`: se elige un usuario de prueba, sin contraseña. Es una entrada de demostración
  y así se dice en pantalla.
- `/t/<código>`: el enlace personal de un trabajador. Lo deja en su carpeta sin crear cuenta.
  Su empleador lo ve en el legajo y puede crearle uno nuevo (`renovarEnlace`): el anterior deja
  de servir y las sesiones abiertas con él se cierran, porque la sesión guarda una huella del
  enlace con que se entró.
- `/administrador/obra` («Puesta en marcha»): por cada obra, lo que le falta para funcionar
  (`puestaEnMarcha(ver)` en `lib/obra`): un contratista, su contrato marco subido y confirmado
  por las dos partes, gente cargada y una fuente de asistencia. Ahí mismo el administrador de
  obra crea una obra de su constructora (`crearObra`) y marca quiénes de su empresa trabajan en
  ella (`colegasDe`, en `lib/permisos`): solo ellos la ven.
- `/administrador/contratista`: el administrador de obra suma un contratista a su obra
  (`agregarContratista`): la empresa por su RUT, la persona que entra por ella y un contrato
  marco vacío, listo para subirle el documento. En la demostración no se manda una invitación.
- `/puerta` («¿Puede entrar hoy?», desde Asistencia): la constructora escribe un RUT o un nombre y ve si esa
  persona puede entrar hoy y, si no, por qué (`consultarEntrada`, en `lib/dia/puerta.ts`). Lo escrito
  viaja en el cuerpo del pedido, no en la dirección.
- `/api/salud`: dice si la web llega a la base, si el proceso de fondo dio su señal de vida y
  cuántos segundos lleva esperando la cola. No
  entrega datos de la obra.

Cada rol tiene su carpeta (`administrador/`, `administrativo/`, `contratista/`,
`trabajador/`). Toda pantalla y toda acción empieza con `exigirUsuario(rol)` o
`exigirTrabajador()` de `lib/sesion` y consulta la base con el filtro de `lib/permisos`.
Lo que comparten las pantallas está en `_ui/`.

## Reglas de la interfaz

- **En el teléfono se toca con el dedo:** un botón o un enlace suelto mide al menos 40 px de alto, y la letra
  de un campo va en 16 px (con menos, el iPhone agranda la página). Ya viene en `boton` y `campo` de `_ui/estilos.ts`.
- **Nada fijo tapa una acción.** Nada flota sobre la página: el chat se abre desde el menú o la barra de arriba.
- **Lo que envía un formulario usa `BotonDeEnvio`** (`_ui/BotonDeEnvio.tsx`): se apaga y gira mientras la acción corre,
  así se nota que el clic llegó y no se manda dos veces.
- **El color nunca va solo:** la barra de la gente lleva su leyenda (`BarraConLeyenda`), y cada grupo abre su lista.
- **A la vista va lo que espera a alguien.** Lo que ya está bien, lo que no le toca a quien mira y lo que se consulta de
  vez en cuando empieza plegado (`_ui/Plegable.tsx`, o un `details` en una lista), siempre con su nombre y cuántos son.
  Nada desaparece: se abre con un clic.
- **El menú va en grupos** (`grupo` en `DESTINOS`): arriba, sin título, lo de todos los días. Una pantalla nueva entra en
  un grupo que ya existe.
- **El chat se abre y se cierra** desde el menú, en toda pantalla; en el teléfono, desde la barra de arriba. En pantalla ancha queda fijo a la derecha y cada quien lo encuentra
  como lo dejó (cookie `chat`); parte cerrado, y su botón cuenta lo nuevo.
- `not-found.tsx` y `error.tsx` dicen en español qué pasó y cómo seguir. La primera no distingue entre lo que no existe y
  lo que quien mira no puede ver.

## Cómo se sube un documento

- `/contratista/cargar`: el contratista carga un trabajador con su legajo, o agrega
  documentos a uno que ya tiene.
- `/administrador/contrato-marco/<id>`: el administrador sube el contrato marco.
- `/contrato-marco/<id>`: las reglas que el agente leyó del contrato marco, cada una con su
  cita, para las dos partes. Cada parte confirma por su lado con `confirmarReglas`
  (el administrador de obra por la constructora, el contratista por la suya). Si se sube otro
  contrato, el agente borra las dos confirmaciones. Datos: `reglasDelContrato(ver, id)` en
  `lib/marco`. Si el contratista no está de acuerdo con una regla, lo escribe (`objetarReglas`):
  le llega como alerta a la constructora y queda a la vista de las dos partes. Las reglas se
  cambian subiendo el anexo o el contrato correcto, no a mano.

Las dos guardan los archivos con `lib/documentos.ts`, crean las filas de `Documento` y
dejan un evento con `lib/eventos.ts`. El formato se reconoce por el contenido del archivo.
Una planilla Excel (`.xlsx`) se guarda ya pasada a texto, una línea por fila, con las fechas y
horas escritas (`lib/excel.ts`, sin dependencias): es lo que el lector del agente sabe leer.
Los formularios que suben archivos (cargar trabajador, cierre de mes, contrato marco) llevan
un campo oculto `envio` con un identificador nuevo en cada dibujo de la página: es la clave
del evento (`claveDeEnvio`), así que dos clics en el mismo botón no duplican los documentos
ni despiertan dos veces al agente.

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
  bitácora. Solo para la constructora. Arriba, si hay algo que decir, cómo está la cola
  (`estadoDeLaCola(ver)` en `lib/eventos.ts`): cuánto espera, cuánto está en proceso, si parece
  detenida y qué no pudo terminar, con «Intentar de nuevo» (`reintentarEvento`).
- `/agente/bitacora`: la misma bitácora como planilla `.csv`, para la constructora; queda
  anotado quién la bajó. Las planillas se arman con `lib/csv.ts`.
- En el legajo, «Historia de este legajo» muestra lo que pasó con ese trabajador según la
  bitácora (`cargarActividad(ver, tope, asignacionId)`); el contratista no ve la bitácora.
- `/legajo/<asignación>/respaldo`: el legajo de un trabajador como planilla `.csv`: documentos y
  firmas, lo que observó el agente con sus citas, veredictos corregidos, historia, días, los
  días que el trabajador reclama y no aparecen (con lo que se le respondió) y meses cerrados. Es lo que la constructora ya ve en pantalla, junto; queda anotado quién lo bajó.
- `/vencimientos` («Lo que vence», desde el expediente y el inicio del contratista): el contrato
  marco, los contratos de trabajo y los papeles con vigencia, por la fecha en que terminan
  (`vencimientos(ver)` en `lib/vencimientos`). Solo muestra; recordar es del agente.
- Cuando el ingreso de un trabajador se aprueba, se rechaza o se retira, él recibe un aviso en
  su carpeta, sin el motivo, y lo da por visto con `avisoVisto`.
- En el legajo, el administrativo puede retirar un ingreso ya aprobado (`retirarIngreso`, con
  motivo): el contratista recibe el aviso y, con documentos nuevos, el ingreso vuelve a quedar
  por decidir.
- `/legajo/<asignación>`: el legajo de un trabajador, para los tres roles con cuenta. A un
  lado el documento y al otro lo que leyó el agente. Al elegir una cita, su texto queda
  marcado en el documento; lo elegido viaja en la dirección (`?doc=` y `?cita=`).

En el legajo, el administrativo aprueba o rechaza el ingreso (solo se aprueba a alguien
con veredicto apto) y cualquiera de la constructora puede corregir el veredicto
escribiendo por qué. Esa corrección se guarda en `Correccion`, ligada a la obra, y es lo
que el agente lee después como criterio. El contratista ve lo mismo sin poder decidir.

- `/criterios`: los criterios de la obra, es decir, cada corrección con su motivo, quién la
  hizo y a quién le cambió el veredicto (`criteriosDeLaObra(ver)` en `lib/correcciones`). El
  administrador de obra puede retirar uno (`retirarCriterio`): queda en la historia y el agente
  deja de leerlo. Se llega desde `/agente`.
- Si el agente no pudo terminar una revisión (el evento quedó fallido o llegó al tope de
  vueltas), el legajo lo dice y ofrece pedirla de nuevo (`reintentarRevision`): vuelve a la
  cola el mismo evento, sin subir nada otra vez.

## El expediente del mandante

- `/expediente`: lleva al expediente de la obra (si hay más de una, las lista). Se llega
  desde el inicio con «Por documento»; no tiene entrada propia en el menú.
- `/expediente/<obra>`: por cada contratista, sus trabajadores y, por trabajador, cómo está
  cada documento pedido: al día, falta, sin firma, con observación o en revisión.

Los datos salen de `expedienteDeObra(ver, obraId)` en `lib/expediente/`, ya filtrados por
alcance. Las columnas son el contrato de trabajo y los papeles de `PAPELES_EXIGIDOS`.
`meses` trae los meses ya cerrados: por trabajador, días trabajados, cotizados y pagados, y
si está al día (`estadoDelMes`). Va sin montos. La página lo muestra en «Por mes» y el informe
descargable lo incluye.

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
  (`cerrarFicha`). Una ficha cerrada no se vuelve a abrir, pero se corrige con un motivo
  (`corregirFicha`, campos `vino-<asignacionId>` y `motivo` de 15 letras o más): queda escrito
  cuándo y por qué, y el agente cruza el día de nuevo. Después muestra el cruce de su gente.
  El campo `faenaDelDia` dice en qué se trabajó (por defecto, la faena del contrato) y
  `faena-<asignacionId>` lo cambia para una persona: el agente revisa que calce con su contrato.
- `/asistencia` — la constructora ve el día de la obra. El administrativo sube la foto del libro
  de un contratista o el archivo de toda la obra (`subirAsistencia`; acepta también `.csv`). No
  se acepta un día fuera del plazo de los contratos. Una hoja que no sirvió (otra fecha, sin
  nadie, no se pudo leer) no cuenta como asistencia y se quita con `quitarAsistencia`, siempre
  que no haya dejado marcas.
- La conexión con el sistema de asistencia de la obra: `conectarAsistencia(obraId, sí o no)`
  la prende o la apaga (`Obra.asistenciaConectadaEn`). Conectada, la obra recibe marcas en
  `POST /api/asistencia?obra=<id>` con la clave de la obra en `Authorization: Bearer`. La clave
  sale de `SESSION_SECRET` y del momento en que se conectó (`claveDeAsistencia`): no se guarda,
  y desconectar y volver a conectar la cambia. Las marcas quedan como una hoja
  ya leída (`recibirMarcas`, en `lib/dia/marcas.ts`) y el agente las cruza igual que una foto.
  `simularMarcas(obraId, fecha)` hace de torniquete: no hay un equipo de verdad en la demo.
  Con la misma clave, `GET /api/asistencia?obra=<id>` le entrega al sistema de acceso quiénes
  tienen hoy el ingreso aprobado (`habilitadosDeLaObra`): RUT, nombre y empresa, nada más.
- Las dos acciones solo guardan y dejan un evento (`ficha_diaria_recibida`,
  `asistencia_recibida`): quien lee la hoja, la cruza con la ficha y deja los hallazgos es el
  agente.
- Los datos salen de `lib/dia/`: `fichaDelDia(ver, fecha, contratoMarcoId?)` y
  `asistenciaDelDia(ver, fecha, obraId?)`. Cada persona trae su estado (`calza`,
  `solo_en_ficha`, `solo_en_asistencia`, `sin_ingreso`, `esperando_asistencia`, `esperando_ficha`,
  `no_vino`)
  y las observaciones abiertas del agente. El estado se calcula en `lib/dia/cruce.ts`, sin base.
- Las dos páginas aceptan `?fecha=AAAA-MM-DD` (hoy en Chile si falta o es un día futuro) y
  `?falla=` con un código de `lib/dia/fallas.ts`.
- Un contratista ve solo su gente y su propio libro. La hoja de toda la obra no la puede abrir.
- Reglas de `cerrarFicha`: no acepta un día fuera del plazo del contrato marco
  (`fuera_de_plazo`); cerrar sin nadie marcado pide confirmarlo con el campo `sinNadie=si`
  (`sin_nadie`); de dos envíos a la vez solo uno cierra y deja evento (`ya_cerrada`). El día
  de una persona en la obra es una sola fila por RUT: si ya es de la gente de otro contrato
  marco, la ficha no la toca (`dia_de_otro`), para que nadie se quede con el día de un
  trabajador ajeno cargando su RUT.
- Mientras la ficha está abierta, `fichaDelDia` no entrega la asistencia ni las observaciones
  de ese día: el contratista declara sin ver lo que marcó el control de acceso. También dice
  `esHoy`, `seTrabaja` (si la obra abre ese día) y `enPlazo`.
- En pantalla: la ficha abierta muestra primero a quienes tienen el ingreso aprobado y pliega al
  resto. Se marca con un toque por persona (`Marcar.tsx`) y por ahora no pide la faena: la
  acción la guarda vacía. La asistencia ofrece a la vista sus tres orígenes: foto del libro,
  archivo del control de acceso y conexión con el sistema de la obra (con su simulador). El cruce (`Personas.tsx`) ordena primero lo que no calza y no repite la observación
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
  Al aprobar se puede mandar `monto` para aplicar otro que el que calculó el agente; en ese
  caso `motivo` es obligatorio y la bitácora guarda los dos montos.
- `/alertas` («Alertas» para la constructora, «Avisos» para el contratista): lo que el agente
  le escribió o le escaló a la empresa de quien mira, y lo que reclamó o respondió otra parte
  (un trabajador, un contratista), lo por leer primero. Datos:
  `avisosDeMiEmpresa(quien)` en `lib/avisos`; el menú muestra cuántos hay por leer
  (`avisosPorLeer`). `marcarAvisoLeido(avisoId)` en `app/avisos/acciones.ts`: lo marca alguien de
  la empresa a la que va dirigido el aviso.
- Al aprobar una sanción, el contratista recibe un aviso con el fundamento.
- `/expediente/<obra>/informe`: el expediente como planilla `.csv` para descargar
  (`informeEnCsv`, en `lib/expediente/informe.ts`). Solo la constructora; queda en la bitácora
  quién lo bajó.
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
- `/cierre/informe?contrato=&periodo=`: ese cierre como planilla `.csv` (planillas recibidas,
  días por trabajador, observaciones y retenciones con su decisión). Solo la constructora.
- Los datos salen de `cierreDelMes(ver, periodo, contratoMarcoId?)` en `lib/mes`: papeles,
  días trabajados, cotizados y pagados por trabajador, lo que no calza y las retenciones del mes.
  El contratista ve una retención recién cuando alguien la aprobó. Con el cuarto argumento
  (`conRespuestas`, solo la constructora) cada persona trae cuántos días del mes confirmó,
  cuántos dijo que no calzan y cuántos reclama porque no aparecen.
- `app/cierre/Mes.tsx` y `Periodo.tsx` son las piezas que comparten las dos páginas.
- La carga de datos trae la asistencia de noviembre de 2026 (`prisma/noviembre.ts`), que es
  contra lo que se cruzan las planillas.


## La carpeta del trabajador

Etapa 4. El trabajador entra con su enlace (`/t/<código>`), sin cuenta, desde el teléfono.

- `/trabajador`: lo último que le avisaron, sus pasos con lo pendiente marcado y la copia de
  sus documentos.
- `/trabajador/bienvenida`: acepta por separado cómo se usan sus datos y firmar desde el
  teléfono (`aceptar(tipo)`; `firmarEnPapel()` si prefiere papel). Cada aceptación es una fila
  de `Consentimiento` con la versión del texto. Los textos están en `lib/carpeta/textos.ts` y
  son provisorios: los tiene que escribir legal.
- `/trabajador/datos`: lo mínimo de la solicitud, RUT y cómo avisarle (`guardarDatos`). Con
  eso la solicitud de un invitado pasa a «enviada».
- `/trabajador/contratacion`: previsión, salud y banco (`guardarContratacion`). Se piden recién
  cuando el empleador aceptó la solicitud. Los ve el empleador y nadie más.
- `/trabajador/firmar`: firma lo que su empleador le envió (`firmar`), o dice que no está de
  acuerdo sin firmar (`objetarDocumento`). La firma y la copia al correo son simuladas.
- `/trabajador/dias`: confirma cada día que le registraron o dice que no calza
  (`responderDia`). Un «no calza» lleva su versión y llega como alerta a la constructora; el
  empleador no ve la respuesta. Si trabajó un día que no aparece en ningún lado, lo dice con
  `reclamarDiaFaltante`: no crea el día, deja el reclamo a la constructora y la constancia para
  él; la constructora le responde desde `/alertas` (`responderDiaFaltante`). Un «no calza» se
  contesta desde `/asistencia`
  (`responderReclamo`): la respuesta queda junto al día y le llega como aviso. No cambia lo
  registrado.
- Todo sale de `carpetaDelTrabajador(ver)` en `lib/carpeta`. Las fallas llegan como `?falla=`
  con un código de `lib/carpeta/fallas.ts`.

Del lado del contratista:

- `/contratista/cargar`: además de cargar el legajo, invita por enlace (`invitarTrabajador`),
  responde la solicitud que mandó el invitado (`responderSolicitud`; rechazar pide motivo) y ve
  a los aceptados que todavía no tienen contrato cargado. Aceptar una solicitud no deja entrar
  a nadie a la obra. Cargarle el contrato a quien venía por solicitud la deja aceptada. La
  constructora no ve a quien solo fue invitado o postuló: aparece recién cuando su empleador
  aceptó la solicitud o lo cargó él mismo.
- En el legajo, un borrador que redactó el agente se completa (`completarBorrador`: el agente
  deja en blanco lo que no sabe) y después se envía a firma (`enviarAFirma`, que no acepta un
  texto con espacios por llenar). Con la firma del empleador y la del trabajador, el borrador
  pasa al legajo con su constancia de firma y el agente revisa de nuevo al trabajador.
- El trabajador ve un borrador recién cuando su empleador lo envió a firma.
