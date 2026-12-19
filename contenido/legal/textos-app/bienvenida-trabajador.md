---
tags: [legal, textos-app, trabajador, datos-personales]
updated: 2026-12-19
---

# Bienvenida del trabajador (propuesta de texto)

**Propuesta de texto, no texto final. [POR CONFIRMAR CON EL ABOGADO]** Ninguna frase de este archivo está aprobada. Reescribe la propuesta de las fichas 07 (DAT3, DAT5) y 08 (PLA3) después de la auditoría del 2026-12-19: aquí solo se afirma lo que hoy hace el código. Lo que no se cumple está al final, en "No afirmar hasta que exista".

## Cómo se usa

- Pantalla `/trabajador/bienvenida`, en el teléfono, a la que el trabajador llega por su enlace personal.
- Español neutro, de "usted", frases cortas. Dos tarjetas, cada una con su pregunta y su botón. Ninguna viene marcada de antemano y ninguna condiciona a la otra.
- Los corchetes se completan antes de mostrar el texto. Mientras haya un corchete sin completar, el texto no se usa con personas reales: la demostración usa datos inventados.
- Al cambiar el texto, cambiar `VERSION_DE_TEXTOS` en `lib/carpeta/textos.ts` (lo hace plataforma): cada aceptación guarda la versión que se leyó.

## Tarjeta 1: sus datos (solo informa)

**Título:** Cómo se usan sus datos

**Qué datos se usan**
- Para su solicitud: su nombre, su RUT, y su teléfono o su correo.
- Si lo contratan: su AFP, su sistema de salud (Fonasa o isapre) y, si usted quiere, los datos de su cuenta bancaria.
- Los documentos de su contrato y de su ingreso a la obra, y los días que le registran en la obra.

**Quién los ve**
- Usted ve su propia carpeta.
- Su empleador, [nombre del contratista], ve sus datos, sus documentos, sus aceptaciones y lo que usted guarde en "Mis datos" y en "Datos para su contrato", incluidos su AFP, su salud y su cuenta.
- La constructora, [nombre del mandante], ve sus documentos de trabajo (contrato, anexos y papeles de ingreso), las planillas de asistencia, de pago y de cotizaciones donde usted aparece, y si su ingreso está aprobado. También ve que usted firmó un documento o que respondió por un día, con la fecha, y lo que usted escriba en "Mis días".
- La constructora no ve su AFP, su salud ni su cuenta bancaria.
- Otros contratistas no ven nada suyo.

**A quién se envían**
- Un programa de inteligencia artificial lee los documentos que su empleador sube. Para leerlos, el archivo completo se envía al proveedor del modelo, [nombre del proveedor], que está fuera de Chile [POR CONFIRMAR: país y condiciones]. [Pendiente: si el proveedor guarda el documento y por cuánto tiempo.]
- Lo que usted escribe en "Mis datos" y en "Datos para su contrato" no se envía al proveedor. Pero si esos datos aparecen escritos en un documento que se sube, el documento sí se envía completo.
- Cada vez que usted acepta algo o firma, la plataforma guarda la fecha, la hora, la dirección IP de su conexión y el navegador que usa.

**Cuánto tiempo se guardan**
- Todavía no hay un plazo definido ni un borrado automático. [Pendiente: plazo por tipo de dato.] Hasta que se defina, esta frase se mantiene así.

**Qué hace el programa y qué hace una persona**
- El programa lee sus documentos, los compara con las reglas de la obra y propone un resultado (apto, observado o no apto). También le pide correcciones a su empleador.
- Su ingreso a la obra lo aprueba o lo rechaza una persona de la constructora.
- En "Mis días", si un día no calza con lo que usted trabajó, marque "No calza" y cuente lo que pasó. El aviso le llega a la constructora, que puede responderle en la misma pantalla. [Plazo de respuesta: por definir; si no se define, escribir "Hoy no hay un plazo fijo de respuesta".] No escriba ahí datos de salud ni de otras personas.

**Cómo pedir algo a una persona**
- Para ver sus datos, corregir uno equivocado o hacer una consulta, escriba a [correo del responsable, por definir] o hable con su empleador, [nombre del contratista].
- Esta información se entrega según la Ley 19.628 sobre protección de la vida privada, en su texto vigente hoy.

**Pregunta:** ¿Leyó cómo se usan sus datos?

**Botones:**
- Sí, la leí.
- Después.

**Línea bajo los botones:** Marcar "Sí, la leí" solo deja anotado que usted leyó esta información. No es una autorización ni cambia sus derechos. Si marca "Después", puede seguir usando su carpeta.

**Pie:** Versión [fecha y número del texto]. Texto en revisión.

## Tarjeta 2: firmar desde el teléfono (usted elige)

**Título:** Firmar desde el teléfono

**Texto**
- Sus documentos de trabajo se pueden firmar desde el teléfono, en esta carpeta, o en papel, en la obra. Usted elige.
- Si elige el teléfono, la firma es una firma electrónica simple: usted toca "Firmar" dentro de su carpeta, a la que entra con su enlace personal. No use ni comparta ese enlace con otra persona: quien lo tenga puede entrar a su carpeta.
- Con cada firma se guardan la fecha, la hora, la dirección IP, el navegador y una huella digital del contenido del documento.
- Para recibir una copia necesitamos un correo personal, no uno de la empresa. [Hoy la copia no se envía: ver "No afirmar".]
- Si elige papel, firmará en la obra. En la plataforma, elegir papel no cambia el estado de su ingreso.
- Si cambia de idea, puede avisarlo por escrito a su empleador. [POR CONFIRMAR CON EL ABOGADO: efecto y registro del aviso. Hoy la plataforma no lo registra.]
- El texto completo de esta autorización está en [enlace a "consentimiento-firma-electronica"].

**Solo en la demostración (recuadro visible):** En esta demostración la firma y el envío de la copia al correo son simulados.

**Pregunta:** ¿Quiere firmar sus documentos de trabajo desde el teléfono?

**Botones:**
- Sí, firmaré desde el teléfono.
- No, prefiero papel.

## Qué cambia desde el 2027-10-15 (nota para el equipo, no va en pantalla)

La Ley 21.719 rige desde el 2027-10-15 (Ley 21.855, publicada el 2026-11-23). Hasta el 2027-10-14 rige el texto anterior de la Ley 19.628. Esta pantalla está escrita para el régimen de hoy. Desde esa fecha habrá que revisarla, al menos, en esto (todo `[POR CONFIRMAR CON EL ABOGADO]`, texto nuevo no vigente todavía):

- Política de tratamiento con fecha y versión, y plazo de conservación por tipo de dato (hoy "pendiente").
- Identificar al responsable de cada tratamiento y un medio de contacto real.
- Derechos de acceso, rectificación, supresión y oposición, con un procedimiento y un plazo.
- Decisiones basadas en tratamiento automatizado (art. 8 bis nuevo): explicación del resultado, intervención humana y posibilidad de pedir revisión. Hoy el trabajador no ve su resultado ni el motivo.
- Transferencia internacional al proveedor del modelo y contrato con el encargado.
- Consentimiento libre, informado y específico (art. 12 nuevo): la tarjeta 2 sigue siendo la única aceptación genuina; la tarjeta 1 sigue siendo solo información.
- Datos biométricos y sensibles: si la obra usa control biométrico, información específica (art. 16 ter nuevo).

## No afirmar hasta que exista

| Frase que NO va | Motivo |
|---|---|
| "No le pedimos certificado de antecedentes" o "no se guarda" | Un certificado subido igual queda en el almacén y llega al modelo si el nombre del archivo no calza con la palabra exacta (`contieneFrase` en `agente/resguardo.ts` y `agente/lecturas.ts`). No hay bloqueo ni borrado en la subida. Solo puede decirse que la plataforma no lo usa para decidir. |
| "Ya lo retiramos" o "lo borramos" (de cualquier dato) | No existe borrado: ni al rechazar una solicitud, ni al término del contrato, ni de la cédula. |
| "La constructora recibe solo lo que necesita" | El mandante ve todos los documentos de los tipos contrato de trabajo, anexo, papel del legajo, asistencia y planillas (`DOCUMENTOS_DEL_MANDANTE` en `lib/permisos/index.ts`), que es una lista provisoria. Las planillas cubren a todos los trabajadores del contratista. |
| "La constructora no ve su cédula" | Una foto de la cédula cargada como papel del legajo cae en la lista que ve el mandante. |
| "Su empleador no ve lo que escriba en Mis días" | La pantalla no se lo muestra, pero el filtro de permisos le da lectura de esas filas (`registrosDia` del contratista) y no separa por columna. |
| "Solo usted y su empleador ven su dirección IP" | El mandante tiene lectura de las firmas de los documentos que ve, con su registro de evidencia. |
| "Solo pedimos los datos necesarios" | Se pide número de cuenta bancaria (opcional) y ningún cruce lo usa. La ficha 07 (DAT2) recomienda no pedirlo. Hay que retirarlo o justificarlo antes de afirmarlo. |
| "Una persona revisará su caso" sin plazo | No hay plazo ni persona responsable fijados. Se puede decir quién recibe el aviso, no cuándo responde. |
| "Un programa propone y una persona decide" a secas | El programa pone el veredicto, redacta correcciones y avisa por sí solo. Solo el ingreso lo decide una persona, y la bandeja muestra el veredicto ya puesto. |
| "Puede pedir una explicación del resultado" o "pedir que una persona lo revise" | El trabajador no ve su veredicto ni el motivo de un rechazo (es para su empleador) y no hay un botón para pedir revisión. Es una obligación del texto nuevo (art. 8 bis), desde el 2027-10-15. |
| "Puede revocar cuando quiera" o "cambiar de idea en la plataforma" | No hay revocación: después de aceptar la firma electrónica desaparece el botón de papel y nada impide firmar. |
| "Le enviamos una copia a su correo" | La copia no se envía: se anota el correo y la hora, y la demostración lo dice. |
| "Sus datos están protegidos" o "seguros" | No hay una medida verificada que respalde la frase. Decir qué se hace, no que quedan protegidos. |
| "La plataforma cumple la ley de datos personales" | Rige el texto anterior de la Ley 19.628 y no se verificó un cumplimiento. Ninguna frase cita la Ley 21.719 como exigible hoy. |
| "Ningún dato suyo sale de Chile" | Los documentos se envían al proveedor del modelo, fuera de Chile. |

## Relacionado

- [[07-datos-personales]]
- [[08-contrato-marco-y-alcance-de-la-plataforma]]
- [[2026-12-19-auditoria-de-fichas]]
- [[consentimiento-firma-electronica]]
- [[aviso-legal]]
- [[README]]
