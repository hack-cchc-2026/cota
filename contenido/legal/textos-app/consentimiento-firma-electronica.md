---
tags: [legal, textos-app, firma-electronica, laboral]
updated: 2026-12-19
---

# Autorización para llevar la documentación de trabajo de forma electrónica (propuesta de texto)

**Propuesta de texto, no texto final. [POR CONFIRMAR CON EL ABOGADO]** Se apoya en las fichas 06 (FIR1, FIR2, FIR3), 04 (entrega electrónica del reglamento y derecho a saber) y en las condiciones de la Dirección del Trabajo (DT) que la auditoría del 2026-12-19 confirmó. Esas condiciones salen de criterio administrativo, no de la ley, y se conocen de segunda mano (el Ord. 789/15 no se abrió en su texto). Solo afirma lo que hoy hace el código; lo que no se cumple está al final, en "No afirmar hasta que exista".

## Dónde va

- Es la segunda tarjeta de `/trabajador/bienvenida` (versión corta en [[bienvenida-trabajador]]) y se muestra completa en "Ver el texto completo".
- Aceptación separada de la información de privacidad. No viene marcada de antemano.
- Nadie la acepta por el trabajador (ver "No afirmar").

## Texto

> **Autorización para firmar y guardar sus documentos de trabajo de forma electrónica**
>
> **Qué autoriza.** Que su empleador, [nombre del contratista], lleve de forma electrónica, en esta plataforma, su contrato de trabajo y sus anexos, y que usted los firme desde su teléfono. [POR CONFIRMAR CON EL ABOGADO: otros documentos de ingreso (derecho a saber, reglamento interno, entrega de elementos de protección). Hasta que se resuelva, esos documentos se firman en papel y no se ofrecen por esta vía.]
>
> **Qué tipo de firma es.** Es una firma electrónica simple. Usted toca "Firmar" dentro de su carpeta personal, a la que entra con su enlace. No se le pide un código adicional. No use ni comparta su enlace con otra persona: quien lo tenga puede entrar a su carpeta. La firma electrónica simple es distinta de la firma electrónica avanzada.
>
> **Qué se guarda.** De cada firma se guardan la fecha, la hora, la dirección IP de su conexión, el navegador que usa y una huella digital del contenido del documento. También se guarda qué versión de este texto usted aceptó.
>
> **Es su decisión.** Puede elegir firmar en papel, en la obra. En la plataforma, elegir papel no cambia el estado de su ingreso. Esta autorización solo trata de la forma de firmar y guardar los documentos. Para qué se usan sus datos de trabajo se explica aparte, en "Cómo se usan sus datos".
>
> **Su copia.** En su carpeta, en "Mis documentos", puede ver una copia de cada documento que firme. Si quiere, anote un correo personal, no uno de la empresa. [Cuando exista el envío automático, agregar: "A ese correo se enviará una copia de cada documento firmado".]
>
> **Cómo retirarla.** Puede retirar esta autorización por escrito, avisando a su empleador a [correo o forma de aviso, por definir]. Retirarla no afecta los documentos que ya firmó. [POR CONFIRMAR CON EL ABOGADO: desde cuándo se firma en papel y cómo queda registrado el retiro. Hoy la plataforma no registra el retiro.]
>
> **Nadie firma por usted.** Su empleador no debe aceptar esta autorización ni firmar ningún documento en su nombre.
>
> **Pregunta:** ¿Autoriza que sus documentos de trabajo se firmen y se guarden de forma electrónica en esta plataforma?
>
> **Botones:** Sí, autorizo. | No, prefiero papel.
>
> **Pie:** Versión [fecha y número del texto]. Texto en revisión.
>
> **Solo en la demostración:** En esta demostración la firma y el envío de la copia al correo son simulados.

## Cláusula para el contrato o el anexo (propuesta)

La DT pide que la autorización conste "en el contrato de trabajo o en un anexo" (Ord. 2965 de 2018). Hoy la plataforma solo registra la aceptación en pantalla. Para acercarse a la letra del criterio, repetirla en el contrato o en el anexo, así:

> "El trabajador declara que, antes de firmar este documento y en forma separada, autorizó que su documentación de trabajo se lleve de forma electrónica en [plataforma], con firma electrónica simple, el [fecha de la aceptación], versión [número] del texto. Puede retirar esa autorización por escrito. En ese caso, firmará en papel."

[POR CONFIRMAR CON EL ABOGADO: si basta con esto, y la regla para un trabajador que ya tiene contrato vigente, para quien la DT pide anexo (Ord. 789/15, de segunda mano).]

## Qué debe revisar el abogado primero (los tres puntos más importantes)

1. **Producción con la plataforma de hoy.** Dos condiciones de la DT, que según la auditoría son "copulativas y no alternativas", no se cumplen: consulta directa por RUT del empleador desde la DT y envío automático a un correo personal del trabajador. Mientras falten, el texto de arriba solo sirve para la demostración. Decidir si en producción se firma en papel hasta que existan.
2. **Si la aceptación en pantalla cumple "por escrito"** (art. 4 de la Ley 19.628 texto vigente: autorización expresa, por escrito, revocable sin efecto retroactivo) y la exigencia de la DT de que conste en el contrato o en un anexo.
3. **Qué documentos entran.** Contrato y anexos, sí (con condiciones). Derecho a saber, reglamento interno y entrega de elementos de protección: las fichas 04 y 06 no concuerdan (la auditoría derribó la premisa de FIR4 sobre el art. 156 del Código del Trabajo). Reconciliar.

## Notas para el equipo (no van en pantalla)

- **Fuerza probatoria:** la firma electrónica simple se mira como firma manuscrita (Ley 19.799, art. 3), pero con valor probatorio "según las reglas generales" (art. 5). Si el trabajador la desconoce, hay que probarla con la bitácora, la IP y el teléfono, y la bitácora es mutable. El enlace personal no es una credencial: puede reenviarse, y la sesión dura 7 días. La ficha 06 (FIR1) propone un segundo factor antes de firmar; no existe.
- **Correo:** la plataforma guarda `copiaEnviadaA` y `copiaEnviadaEn` con la fecha de la firma, pero no envía nada. Aceptar la firma electrónica no exige dar un correo (`firmar` en `app/trabajador/acciones.ts` solo comprueba que exista la aceptación). Para cumplir la DT habría que exigirlo y enviar la copia.
- **El retiro** no tiene botón: `firmarEnPapel` solo se muestra antes de aceptar. Después de aceptar, nada impide seguir firmando desde el teléfono.
- **Quién acepta:** nada en el código impide que el empleador use el enlace del trabajador. La ficha 06 (FIR3) pide que nunca acepte ni firme por él; `asistidaPorContratista` es una declaración del propio contratista, no una prueba.
- **Régimen de datos:** rige hoy el texto anterior de la Ley 19.628; el texto nuevo rige desde el 2027-10-15 y presume que un consentimiento pedido sin necesidad en un contrato no es libre (art. 12 nuevo). Por eso esta autorización trata solo de la forma de firmar, tiene alternativa en papel y no condiciona el ingreso.
- **Alcance de la DT:** los requisitos de la DT son sobre el sistema del empleador (el contratista). La plataforma es de la constructora y cada contratista ve solo lo suyo. Cómo se materializa la consulta directa por RUT del empleador está abierto (ficha 06, FIR2).
- **Plazo del contrato:** firmar por teléfono no alarga el plazo del art. 9 del Código del Trabajo para escriturar (15 días, o 5 si es por obra, trabajo o servicio determinado o de menos de 30 días). Un texto no debe presentarla como forma de ganar tiempo.

## No afirmar hasta que exista

| Frase que NO va | Motivo |
|---|---|
| "Le enviaremos una copia a su correo personal" o "le llega una copia" | No se envía: solo se anota el correo y la hora. En la demostración está simulado. Es una condición esencial de la DT. |
| "La Dirección del Trabajo puede consultar sus documentos" o "cumple lo que exige la Dirección del Trabajo" | No existe la consulta directa por RUT del empleador ni la medida de seguridad acordada para la fiscalización. |
| "El documento queda guardado sin posibilidad de cambiarlo", "inalterable", "constancia" | Se guarda una huella del contenido, pero la bitácora es una tabla común y se puede modificar, sin sello externo. |
| "Vale igual que el papel", "es legal", "tiene plena validez", "firma válida" | No está confirmado por el abogado. La firma simple tiene valor según las reglas generales y la DT dice que solo la avanzada acredita fehacientemente la identidad (Ord. 82, de segunda mano). |
| "La firma identifica con certeza a quien firma" | El enlace no es una credencial y no hay segundo factor. |
| "Puede cambiar de idea cuando quiera" (en la plataforma) | Después de aceptar, no hay cómo retirar la autorización ni registro del retiro. |
| "Su empleador no puede firmar por usted" (como garantía del sistema) | Nada en el código lo impide. Solo se puede decir que no debe hacerlo. |
| "Esta aceptación es su autorización por escrito" | No verificado si una aceptación en pantalla cumple el "por escrito" del art. 4 antiguo ni la exigencia de constar en el contrato o anexo. |
| "También puede firmar el reglamento interno, la entrega de elementos de protección y el derecho a saber desde el teléfono" | Las fichas 04 y 06 no concuerdan; la auditoría pide reconciliarlas. |
| Cualquier cita de la Ley 21.719 como exigible hoy | Rige desde el 2027-10-15. |

## Relacionado

- [[06-firma-electronica-y-prueba]]
- [[04-seguridad-accidentes-licencias]]
- [[07-datos-personales]]
- [[2026-12-19-auditoria-de-fichas]]
- [[bienvenida-trabajador]]
- [[aviso-legal]]
- [[README]]
