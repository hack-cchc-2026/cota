# Decisiones tomadas para la demo

Lo que se decidió sin preguntar durante la noche del sábado 19 al domingo 20 de diciembre,
para no detener el trabajo. Cada una dice qué se eligió y por qué, para poder revisarla.

## Horario

- **La línea del `CLAUDE.md` que pone el corte el sábado a las 20:00 está desactualizada.**
  Lo confirmó la persona el sábado 19 en la tarde: se sigue subiendo a `main` con normalidad,
  se congela el domingo 20 a las 07:00 (después solo arreglos) y la entrega es el domingo 20 a
  las 09:00. **Pendiente para plataforma:** actualizar la sección 14 del `CLAUDE.md` (corte,
  ficha del proyecto y cierre de código) con estas horas.

## Subir carpeta de trabajadores

- **No se construyó una herramienta nueva.** La pantalla «Cargar una carpeta» del contratista
  ya recibía muchos archivos, los leía, los asignaba por nombre y RUT, mostraba el resumen,
  dejaba mover archivos a mano, creaba a los trabajadores al confirmar y corría la revisión de
  siempre. Se le agregó lo que faltaba: aceptar un `.zip`, un botón en el chat que lleva a
  ella y una línea por trabajador en el aviso que queda en el chat.
- **Agrupar por subcarpeta:** el agente agrupa leyendo cada documento, no por la carpeta en
  que viene. La subcarpeta queda escrita en el nombre del archivo, a la vista de la persona.
  Es más seguro: una carpeta mal nombrada no manda un papel al legajo equivocado.
- **En el aviso del chat no van montos.** La razón de un veredicto puede nombrar un sueldo;
  en el chat lo lee también la constructora, así que la cifra se reemplaza por «[monto]».
- **Topes del `.zip`:** 80 archivos, 10 MB por archivo y 60 MB en total ya abierto.
- **La carpeta de ejemplo no se subió a la página de la demo.** Crearía tres trabajadores
  reales en la obra de la demo y gastaría saldo del modelo. Los veredictos anotados en su
  README son los esperados, no los observados.

## Cruce de la nómina contra el F30-1

- **Ya existía y no se tocó.** El cierre de mes del agente deja una observación por cada
  persona que trabajó en el mes y no aparece en el F30-1, con su nombre, y se la avisa al
  contratista y a la constructora. El semáforo se pone rojo cuando falta el F30-1 con el
  plazo vencido o hay días trabajados sin cotizar.

## Contratista sin F30-1 del mes anterior

- **Queda como aviso, no como bloqueo.** Dejar sin habilitar a toda la gente de un
  contratista por un papel de la empresa es una decisión con consecuencias que el agente no
  debe tomar solo, y la regla legal no está confirmada. Hoy el semáforo lo pone en rojo, con
  el consejo «No pagues el estado de pago hasta que lo entregue», y el agente propone la
  retención para que la decida una persona.

## Monto en riesgo

- **Es una estimación y así se dice en pantalla.** Suma las cotizaciones de los días
  trabajados y no cotizados del mes que se cierra: sueldo mensual dividido en 30, por los días
  sin cotizar, por la suma de los porcentajes. No incluye sueldos impagos, finiquitos,
  intereses ni multas.
- **Los porcentajes están en `contenido/obra/monto-en-riesgo.json`,** todos marcados «por
  confirmar con el abogado y Previred». Son aproximados y se editan sin tocar el código.
- **Solo lo ve la constructora, y solo el total por contratista.** El sueldo de cada persona
  se usa para sumar y no sale del servidor. El contratista no ve este monto.
- **No se metió dentro del cálculo del semáforo.** Va como una línea aparte debajo de cada
  contratista, para no cambiar los colores ni las pruebas del semáforo a horas de la demo.

## Vencimientos

- **Se agregaron avisos a 15 y a 1 día, sin quitar los de 30 y 7.** Se pidió 15, 7 y 1; el
  de 30 ya existía y las instrucciones de obra lo nombran, así que se dejó.
- **Los avisos automáticos siguen cubriendo el examen de altura y el permiso de trabajo.** El
  contrato a plazo y el término de la obra se ven en la pantalla «Vencimientos» y en el
  semáforo, pero el agente no manda un aviso propio por ellos: sería una conducta nueva del
  agente sin poder correr el examen.

## Casos 11, 12 y 13

- **No se movieron al examen.** Siguen en `examen/casos/propuestos/`. Moverlos rompe la carga
  de datos de la demo (no tienen receta en `prisma/seed.ts`) y el agente todavía no tiene las
  reglas de permiso de trabajo, edad mínima y examen de altura por faena. Tampoco se pudo
  correr `pnpm examen`: pide la clave del modelo y una base de datos que este computador no
  tiene.

## Un legajo completo en un solo PDF

- **Se comprobó en la página que el agente no lo separaba:** un PDF inventado de cuatro
  páginas (contrato y tres papeles) quedó entero como «Contrato de trabajo».
- **Ahora el agente lo separa antes de leerlo** (`agente/separar.ts`): el lector dice qué
  documento hay en cada tramo de páginas y el código corta el archivo en uno por papel. Las
  páginas no se reescriben.
- **El archivo original se borra una vez separado.** Todas sus páginas quedan en las partes;
  guardarlo además entero lo dejaría como un archivo «sin dueño» en el resumen.
- **Si la separación falla o el lector devuelve algo que no cubre todas las páginas, el
  archivo queda entero,** como antes. Tope: 60 páginas.
- **La llamada al modelo de este paso no se pudo probar antes de subirla:** el servidor local
  no tiene la clave. Se prueba en la página desplegada con el legajo inventado.

## La carpeta en vivo

- **Urgencia de un arreglo, por confirmar con obra.** Sale solo del contrato leído, en código
  (`app/_ui/urgencia.ts`): si el trabajador empieza en tres días o menos, o su contrato ya
  empezó, es urgente, porque sin el arreglo no pasa la portería. Si entra después, se dice que
  se puede arreglar en los próximos días. Si el contrato no trae fecha de inicio, no se marca
  urgente. Los tres días cubren un viernes para el lunes.
- **«Agregar a los tres» agrega a todos los nuevos de la carpeta y la da por buena.** Cada RUT
  se valida igual que al agregarlos de a uno. Queda el botón para agregar solo a una persona.
- **Lo que se mueve en pantalla sale de lo guardado.** La página se pide de nuevo cada dos
  segundos mientras el agente lee o revisa; no hay avance simulado.
- **Una fila por trabajador, ordenada una sola vez al final.** Con 30 personas, una tarjeta por
  cada una alargaba la página. Cada fila dice en una línea qué falta y cuánto apura, y se abre
  para ver los archivos y el arreglo. Mientras alguien sigue en lectura o revisión, las filas
  quedan en el orden en que aparecieron; cuando todos tienen veredicto se agrupan: urgentes,
  entran esta semana (en cuatro a siete días, por confirmar con obra), pueden esperar unos
  días, pueden entrar. Con cinco personas o menos se abre sola la primera con algo por arreglar.
