---
tags: [legal, textos-app, trabajador, datos-personales]
updated: 2026-12-19
---

# Bienvenida del trabajador (propuesta de texto, estándar 2027)

**Propuesta de texto, no texto final. [POR CONFIRMAR CON EL ABOGADO]** Ninguna frase de este archivo está aprobada. Por orden del abogado, la plataforma nace diseñada para el estándar de la Ley 21.719 (vigencia desde el 15 de octubre de 2027). Hoy rige la Ley 19.628 en su texto antiguo. Por eso este texto tiene el contenido de un aviso de nivel alto, pero **cada frase de pantalla es verdadera con el código de hoy**. Lo que la plataforma aún no hace no se afirma: está en "No afirmar hasta que exista", con el motivo y la tarea de construcción (T1 a T8 y X1 a X13, definidas en [[README]]). Se apoya en [[09-datos-personales-estandar-2027]] (EST1, EST2, EST3, EST4, EST6, EST7, EST9) y en [[2026-12-19-auditoria-de-fichas]].

## Cómo se usa

- Pantalla `/trabajador/bienvenida`, en el teléfono, a la que el trabajador llega por su enlace personal.
- Español neutro, de "usted", frases cortas. Dos tarjetas separadas, cada una con su pregunta y su botón. Ninguna viene marcada de antemano y ninguna condiciona a la otra.
- Aviso en dos capas: la tarjeta 1 muestra primero un resumen de seis líneas y, bajo "Ver el detalle", el texto completo. La política pública con fecha y versión (art. 14 ter, vigencia desde el 15 de octubre de 2027) todavía no existe: hasta entonces el detalle de esta tarjeta es el texto completo (tarea T6).
- Los corchetes se completan antes de mostrar el texto. Mientras haya un corchete sin completar, el texto no se usa con personas reales: la demostración usa datos inventados.
- Al cambiar el texto, cambiar `VERSION_DE_TEXTOS` en `lib/carpeta/textos.ts` (lo hace plataforma): cada aceptación guarda la versión que se leyó.

## Tarjeta 1: cómo se usan sus datos (solo informa)

**Título:** Cómo se usan sus datos

**Resumen**
- Su empleador, [nombre del contratista], decide para qué se usan sus datos de trabajo.
- La plataforma los guarda y los lee para su empleador y para la constructora, [nombre del mandante].
- Un programa propone un resultado sobre sus documentos. Una persona de la constructora decide su ingreso a la obra.
- Sus documentos se leen con un servicio de un tercero, fuera de Chile.
- Usted puede pedir ver sus datos, corregirlos o que una persona revise lo que le afecte.
- Firmar desde el teléfono es aparte y opcional: está en la tarjeta 2.

**Ver el detalle**

**1. Quién es responsable**
- Su empleador, [nombre del contratista], es quien decide para qué se usan sus datos de trabajo.
- La constructora, [nombre del mandante], decide para qué usa los datos que ve para verificar el cumplimiento en su obra.
- La plataforma, [nombre del operador], guarda y lee esos datos para ambos. Su contacto para estos temas es [correo del responsable de datos, por definir].

**2. Para qué se usan**
- Evaluar su solicitud de ingreso a la obra.
- Llevar su contrato, sus anexos, sus días trabajados y sus firmas.
- Comparar sus documentos con las reglas de la obra y avisar si algo no calza.
- Que la constructora verifique que los contratistas de su obra cumplen con sus trabajadores.

**3. Base de licitud: por qué se pueden usar sus datos**
- Su solicitud de ingreso: porque usted la pidió.
- Su contrato, su pago, su jornada y sus cotizaciones: porque son necesarios para su contrato de trabajo y para obligaciones que la ley laboral impone a su empleador.
- La verificación de la constructora: porque la constructora puede revisar que sus contratistas cumplan sus obligaciones laborales y tiene interés en que se cumplan en su obra.
- La firma desde el teléfono: solo si usted lo acepta (tarjeta 2). Esa es la única aceptación que se le pide.
- Marcar "Sí, la leí" en esta tarjeta no es una autorización: solo deja anotado que usted leyó esta información.
- [POR CONFIRMAR CON EL ABOGADO: base de licitud de cada tratamiento, en especial el control de asistencia y la verificación de la constructora.]

**4. Qué datos se usan**
- Para su solicitud: su nombre, su RUT, una foto de su cédula, y su teléfono o su correo.
- Si lo contratan: su AFP, su sistema de salud (Fonasa o isapre) y, si usted quiere, los datos de su cuenta bancaria.
- Los documentos de su contrato y de su ingreso a la obra, y los días que le registran en la obra.
- No se le piden su certificado de antecedentes ni diagnósticos médicos. No suba esos documentos.

**5. Quién los ve**
- Usted ve su propia carpeta.
- Su empleador ve sus datos, sus documentos, sus aceptaciones, lo que usted guarde en "Mis datos" y en "Datos para su contrato" (incluidos su AFP, su salud y su cuenta) y lo que usted escriba en "Mis días".
- La constructora ve los documentos de trabajo (contrato, anexos y papeles de ingreso), las planillas de asistencia, de pago y de cotizaciones donde usted aparece, si su ingreso está aprobado, y el registro de sus firmas, con fecha, hora, dirección IP y navegador. Si una foto de su cédula queda entre sus papeles, la constructora puede verla. También ve lo que usted escriba en "Mis días".
- La constructora no ve su AFP, su salud ni su cuenta bancaria.
- Otros contratistas no ven nada suyo.

**6. A quién se envían: el proveedor del modelo y la transferencia fuera de Chile**
- Un programa de la plataforma lee los documentos que su empleador sube. Para leerlos, el archivo completo se envía a un servicio de un tercero, el proveedor del modelo, [nombre del proveedor], que está fuera de Chile [POR CONFIRMAR: país y condiciones]. [Pendiente: si el proveedor guarda el documento y por cuánto tiempo.]
- Lo que usted escribe en "Mis datos" y en "Datos para su contrato" no se envía a ese servicio. Pero si esos datos aparecen en un documento que se sube, el documento sí se envía completo.
- Cada vez que usted acepta algo o firma, la plataforma guarda la fecha, la hora, la dirección IP de su conexión y el navegador que usa.

**7. Cuánto tiempo se guardan**
- Todavía no hay un plazo definido ni un borrado automático. [Pendiente: plazo por tipo de dato.] Cuando se defina, se lo informaremos aquí.
- Algunos datos de su trabajo se guardan por un tiempo porque la ley laboral lo exige, por lo que no siempre se podrán eliminar de inmediato.

**8. Qué hace el programa y qué hace una persona**
- El programa lee sus documentos, los compara con las reglas de la obra y propone un resultado (apto, observado o no apto). También le pide correcciones a su empleador, sin que una persona las revise antes.
- El programa no aprueba ni rechaza su ingreso a la obra: eso lo hace una persona de la constructora.
- Hoy usted no ve en la plataforma el resultado de sus documentos ni el motivo. Su empleador y la constructora sí lo ven.
- Puede pedir que una persona revise lo que le afecte. Pídalo a su empleador o a [correo del responsable de datos, por definir]. Hoy no hay un plazo fijo de respuesta.
- En "Mis días", si un día no calza con lo que usted trabajó, marque "No calza" y cuente lo que pasó. El aviso le llega a la constructora, que puede responderle en la misma pantalla. No escriba ahí datos de salud ni de otras personas.

**9. Sus derechos y cómo ejercerlos**
- Hoy, según la Ley 19.628 vigente, usted puede pedir información sobre sus datos, de dónde salieron, para qué se usan y a quién se envían. Puede pedir que se corrijan si están equivocados o incompletos, y que se eliminen cuando no haya fundamento legal para guardarlos.
- Para pedirlo, escriba a [correo del responsable de datos, por definir] o hable con su empleador, [nombre del contratista]. Hoy no hay un plazo fijo de respuesta ni un número de seguimiento.
- Si no le responden dentro de dos días hábiles, o le dicen que no, la Ley 19.628 vigente permite recurrir a un juez de letras en lo civil. [POR CONFIRMAR CON EL ABOGADO: que esta regla aplique a la plataforma.]
- Desde el 15 de octubre de 2027 regirá la Ley 21.719 (vigencia desde el 15 de octubre de 2027), con más derechos, entre ellos el de no ser objeto solo de una decisión tomada por un programa. La plataforma se está construyendo para ese nivel. Las funciones que aún faltan no se anuncian aquí hasta que existan.

**Pregunta:** ¿Leyó cómo se usan sus datos?

**Botones:**
- Sí, la leí.
- Después.

**Línea bajo los botones:** Marcar "Sí, la leí" solo deja anotado que usted leyó esta información. No es una autorización ni cambia sus derechos. Si marca "Después", puede seguir usando su carpeta.

**Pie:** Versión [fecha y número del texto]. Texto en revisión.

## Tarjeta 2: firmar desde el teléfono (aparte y opcional)

**Título:** Firmar desde el teléfono

**Texto**
- Esta tarjeta es aparte de la anterior. Usted elige.
- Sus documentos de trabajo se pueden firmar desde el teléfono, en esta carpeta, o en papel, en la obra.
- Si elige el teléfono, la firma es una firma electrónica simple: usted toca "Firmar" dentro de su carpeta, a la que entra con su enlace personal. No use ni comparta ese enlace con otra persona: quien lo tenga puede entrar a su carpeta.
- Con cada firma se guardan la fecha, la hora, la dirección IP, el navegador y una huella digital del contenido del documento.
- Si elige papel, firmará en la obra. En la plataforma, elegir papel no cambia el estado de su ingreso.
- Para recibir una copia necesitamos un correo personal, no uno de la empresa. [Hoy la copia no se envía: ver "No afirmar".]
- Si cambia de idea, puede avisarlo por escrito a su empleador. [POR CONFIRMAR CON EL ABOGADO: efecto y registro del aviso. Hoy la plataforma no lo registra.]
- El texto completo de esta autorización está en [enlace a "consentimiento-firma-electronica"].

**Solo en la demostración (recuadro visible):** En esta demostración la firma y el envío de la copia al correo son simulados.

**Pregunta:** ¿Quiere firmar sus documentos de trabajo desde el teléfono?

**Botones:**
- Sí, firmaré desde el teléfono.
- No, prefiero papel.

## Notas para el equipo (no van en pantalla)

- **Qué cumple hoy este texto del estándar 2027:** deber de información con responsable, finalidades, base de licitud, categorías de datos, destinatarios, transferencia, derechos, decisión automatizada y firma electrónica como aceptación aparte (EST2 y EST3). Faltan, por construir: plazo de conservación (T7), canal de derechos con folio y plazo (T5), explicación y revisión humana demostrable (T4), contrato de encargo y garantías de la transferencia (T8) y la política pública versionada (T6).
- **Líneas que se editan cuando se construya la función:**
  - Cuando se quite el campo de cuenta bancaria y se limite la cédula al anverso (T2): borrar "y, si usted quiere, los datos de su cuenta bancaria" y "una foto de su cédula" pasa a "una foto del frente de su cédula, que se elimina cuando su empleador decide sobre su solicitud".
  - Cuando exista el filtro de antecedentes (T1): reemplazar el último punto de la sección 4 por "Si sube un certificado de antecedentes, la plataforma lo rechaza y no lo guarda".
  - Cuando el mandante deje de ver la cédula y el comentario libre (T2): corregir la sección 5.
  - Cuando exista el plazo (T7): completar la sección 7.
  - Cuando exista "Mis datos" y el folio (T5): reescribir las secciones 8 y 9 con botones y plazo.
- **Hasta que se cumpla la tarea,** no se debe agregar a este texto ninguna frase de la tabla siguiente.
- **Régimen de datos:** ninguna frase de pantalla dice "la ley exige" ni "cumplimos la Ley 21.719" como hecho presente. Toda cita de la ley nueva lleva "(vigencia desde el 15 de octubre de 2027)".
- **Medir la aprobación sin cambios** de la persona de la constructora (EST4) es un tratamiento de datos de esa persona: se le informa en el aviso legal, no aquí.

## No afirmar hasta que exista

| Frase que NO va | Motivo (con el código de hoy) | Qué construir |
|---|---|---|
| "No le pedimos certificado de antecedentes", "no se guarda" | Un certificado subido igual queda en el almacén y llega al modelo si el nombre del archivo no calza con la palabra exacta (`contieneFrase` en `agente/resguardo.ts` y `agente/lecturas.ts`). No hay bloqueo ni borrado en la subida. Solo puede decirse que la plataforma no lo usa para decidir. | T1 |
| "Ya lo retiramos", "lo borramos", "se elimina al cerrar su solicitud" (de cualquier dato) | No existe borrado: ni al rechazar una solicitud, ni al término del contrato, ni de la imagen de la cédula. | T2 y T7 |
| "Solo pedimos los datos necesarios", "no pedimos su cuenta bancaria" | Se piden banco, tipo y número de cuenta (opcional) y ningún cruce los usa; se piden los dos lados de la cédula y el archivo completo queda guardado. | T2 |
| "La constructora recibe solo lo que necesita", "la constructora no ve su cédula" | El mandante ve todos los documentos de los tipos contrato de trabajo, anexo, papel del legajo, asistencia y planillas (`DOCUMENTOS_DEL_MANDANTE` en `lib/permisos/index.ts`), lista provisoria. Una cédula cargada como papel del legajo cae en esa lista. Las planillas cubren a todos los trabajadores del contratista. | T2 |
| "Su empleador no ve lo que escriba en Mis días" | La pantalla no se lo muestra, pero el filtro de permisos le da lectura de esas filas (`registrosDia`) y no separa por columna. | T2 y T5 |
| "Solo usted y su empleador ven su dirección IP" | El mandante tiene lectura de las firmas de los documentos que ve, con su registro de evidencia. | T2 |
| "Conservamos sus datos por [plazo]", "se eliminan después de [plazo]" | No hay plazo definido ni eliminación programada. `agente/instrucciones/10-cierre.md` dice que no se borra nada de una carpeta cerrada. | T7 (el plazo lo fija el abogado) |
| "Le respondemos en [plazo]", "una persona revisará su caso" (con plazo o dueño) | No hay plazo ni persona responsable fijados para un "No calza" ni para una solicitud. Se puede decir quién recibe el aviso, no cuándo responde. | T5 |
| "Puede ver, descargar, corregir o pedir la eliminación de sus datos aquí, con un botón" | No hay pantalla de acceso a los propios datos ni de eliminación; el canal es un correo por definir. Tampoco hay folio ni acuse. | T5 |
| "Puede ver su resultado y el motivo", "puede pedir una explicación del resultado", "puede pedir que una persona lo revise desde la plataforma" | El trabajador no ve su resultado ni el motivo de un rechazo (es para su empleador) y no hay botón para pedir revisión. Es parte del estándar de 2027 (art. 8 bis, vigencia desde el 15 de octubre de 2027). | T4 y T5 |
| "Un programa propone y una persona decide" a secas, "una persona revisa cada propuesta" | El programa pone el resultado, redacta correcciones y avisa por sí solo. Solo el ingreso lo decide una persona, y la bandeja muestra el resultado ya puesto. No hay motivo obligatorio al discrepar ni registro de lo que la persona abrió antes de aprobar. | T4 |
| "La plataforma trata sus datos por encargo, con contrato", "cada proveedor está autorizado por escrito" | No hay contrato de encargo ni cadena de subencargo con el proveedor del modelo. | T8 |
| "La transferencia al extranjero está amparada", "el proveedor no guarda ni usa sus documentos" | No se verificaron las condiciones del proveedor (retención, uso, país) ni existe un instrumento de garantías. | X8 y T8 |
| "Su información no se usa para mejorar el programa", "sus datos no se entregan a nadie más", "solo se usan para lo indicado" | No hay una prohibición escrita ni contractual, y no se verificó quién más recibe datos (alojamiento, proveedor del modelo). Se fija por diseño en el contrato de encargo y se verifica con cada proveedor. | T8 y X8 |
| "Sus datos están protegidos", "seguros", "cifrados" | No hay una medida verificada que respalde la frase. Decir qué se hace, no que quedan protegidos. | X6 |
| "Las acciones quedan registradas y no se pueden modificar" | La bitácora es una tabla común y `avisarAlEmpleador` sobrescribe con `upsert`. | T3 |
| "Si hay una filtración, le avisaremos" | No hay protocolo de brechas escrito ni aviso al titular construido. | X6 |
| "Política de privacidad completa, con fecha y versión: [enlace]" | La política pública no existe; el detalle de la tarjeta 1 es su base. | T6 |
| "Puede cambiar de idea en la plataforma" o "retirar su firma cuando quiera" | No hay revocación: después de aceptar la firma electrónica desaparece el botón de papel y nada impide firmar. | X1 |
| "Le enviamos una copia a su correo" | La copia no se envía: se anota el correo y la hora, y la demostración lo dice. | X2 |
| "La plataforma cumple la ley de datos personales", "cumple la Ley 21.719" | Rige el texto anterior de la Ley 19.628 y no se verificó un cumplimiento. Ninguna frase cita la Ley 21.719 como exigible hoy. | Todas las tareas; confirmación del abogado |
| "Ningún dato suyo sale de Chile" | Los documentos se envían al proveedor del modelo, fuera de Chile. | No aplica (es falsa) |

## Relacionado

- [[09-datos-personales-estandar-2027]]
- [[07-datos-personales]]
- [[08-contrato-marco-y-alcance-de-la-plataforma]]
- [[2026-12-19-auditoria-de-fichas]]
- [[consentimiento-firma-electronica]]
- [[aviso-legal]]
- [[README]]
