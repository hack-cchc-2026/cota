# Decisiones tomadas para la demo

Lo que se decidió sin preguntar durante la noche del sábado 19 al domingo 20 de diciembre,
para no detener el trabajo. Cada una dice qué se eligió y por qué, para poder revisarla.

## Horario

- **El corte del `CLAUDE.md` (sábado 20:00, «no entra nada nuevo») no se respetó.** La
  persona pidió seguir con funciones nuevas hasta las 07:00 del domingo. El `CLAUDE.md` dice
  otra cosa y lo mantiene plataforma: queda anotado aquí para que se actualice o se discuta.
  El cierre de código sigue siendo el domingo 20 a las 10:00.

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
