---
tags: [legal, textos-app, aviso-legal]
updated: 2026-12-19
---

# Aviso legal de la plataforma (propuesta de texto)

**Propuesta de texto, no texto final. [POR CONFIRMAR CON EL ABOGADO]** Reescribe PLA3 (ficha 08) después de la auditoría del 2026-12-19. Solo afirma lo que hoy hace el código; lo que no se cumple está al final, en "No afirmar hasta que exista".

## Dónde va

- Aviso común: pie de cada pantalla (versión corta, primera frase y enlace) y pantalla completa en el primer ingreso de cada persona.
- Una línea propia para cada rol, en su pantalla de inicio.
- Recuadro de demostración: visible mientras la plataforma use datos inventados.
- Español neutro, de "usted". Sin jerga: decir "resultado" y "observación", no "veredicto" ni "hallazgo".

## Aviso común (constructora, contratista y trabajador)

> **Antes de usar la plataforma**
>
> La plataforma lee documentos, los compara con las reglas de la obra y propone un resultado. No aprueba ingresos, no aplica multas ni retenciones y no decide sobre contratos de trabajo ni despidos. Esas decisiones las toma una persona.
>
> El resultado es una ayuda de revisión. No reemplaza la asesoría de un abogado ni los documentos que exige la ley.
>
> La plataforma puede equivocarse. Compare siempre con el documento original.
>
> **Cómo se corrige un resultado.** Una persona de la constructora (administrador de obra o administrativo de obra) puede cambiar el resultado y debe escribir el motivo. Queda anotado quién lo cambió, cuándo y por qué, y ese motivo se usa como criterio de esa obra en las revisiones siguientes.
>
> **Sobre el registro.** La plataforma anota lo que hizo el programa y lo que decidió cada persona. Ese registro es una ayuda de control interno: no es un certificado y no reemplaza los documentos firmados.
>
> Usar la plataforma no cambia las obligaciones que la ley impone a la constructora ni al contratista.

## Línea para la constructora (administrador y administrativo de obra)

> Antes de aprobar un ingreso o de decidir una amonestación, una multa o una retención, abra el documento y revise la cita que se muestra. El resultado del programa aparece ya puesto: no lo acepte sin revisarlo. La decisión es suya.

## Línea para el contratista

> Las observaciones son propuestas de revisión. Para corregir un papel, cargue el documento corregido y la plataforma lo revisa de nuevo. Si no está de acuerdo con una regla que se leyó del contrato marco, puede escribirlo en la pantalla del contrato: le llega como alerta a la constructora. Si no está de acuerdo con una observación sobre un trabajador, hable con la constructora: solo una persona de ella puede cambiar ese resultado.

## Línea para el trabajador

> Aquí puede ver sus documentos y los días que le registraron. Si un día no calza, marque "No calza" y cuente lo que pasó: el aviso le llega a la constructora. Esta plataforma no reemplaza su contrato ni sus derechos. Para saber cómo se usan sus datos, lea "Cómo se usan sus datos" en su carpeta.

## Solo en la demostración (recuadro visible)

> **Demostración.** La firma, el envío de la copia al correo, los mensajes, el control de acceso y las planillas son simulados. Las personas, las empresas y los datos son inventados. La firma de esta demostración no sirve como firma de un contrato de trabajo.

## Notas para el equipo (no van en pantalla)

- **Quién corrige:** `corregir_veredicto` lo tienen el administrador y el administrativo de obra (`lib/permisos/index.ts`); el contratista no. Exige un motivo y guarda la corrección ligada a la obra, que el agente lee después como criterio. El administrador puede retirar un criterio (`retirar_criterio`). Por eso el aviso dice quién corrige y que el motivo pasa a ser criterio de la obra.
- **Sesgo de anclaje:** la bandeja muestra el veredicto ya puesto. La línea para la constructora lo dice a propósito, porque la ficha 07 (DAT5) advierte que "una persona decide" no se sostiene si la persona aprueba sin revisar.
- **El registro:** el aviso lo describe como ayuda de control interno y no como constancia. La bitácora hoy es una tabla común y se puede modificar (ficha 06, FIR5; auditoría, hallazgo de código sobre `avisarAlEmpleador`).
- **Dolo y culpa grave:** este aviso no contiene limitación ni renuncia de responsabilidad. Si el equipo quiere una limitación (tope, exclusión de daños indirectos), va en los términos de uso entre la constructora y quien opere la plataforma (PLA4), nunca en una pantalla, y con la excepción expresa de dolo y culpa grave (Código Civil arts. 44 y 1465; interpretación contra quien redactó, art. 1566). Un tope de "lo pagado en 12 meses" vale $0 en un piloto gratuito (auditoría, PLA4).
- **El aviso no sustituye** la información de privacidad ni la autorización de firma electrónica: van aparte ([[bienvenida-trabajador]], [[consentimiento-firma-electronica]]).
- **Régimen de datos:** este archivo no cita la Ley 21.719 como exigible. Rige hoy el texto anterior de la Ley 19.628; el texto nuevo rige desde el 2027-10-15.

## No afirmar hasta que exista

| Frase que NO va | Motivo |
|---|---|
| "La constructora queda protegida", "cubierta", "exenta", "libre de responsabilidad" | Ni el registro ni la revisión de la plataforma excluyen la responsabilidad del mandante (arts. 183-B, 183-C y 183-D del Código del Trabajo, ficha 08 PLA1, confirmada por la auditoría). |
| "Si el agente dijo que estaba en regla, la responsabilidad es del contratista" | Prohibida por ficha 08. No está confirmada por el abogado (`CLAUDE.md`, sección 15). |
| "Queda constancia", "queda como prueba", "evidencia legal", "respaldo judicial" | La bitácora es mutable y sin sello externo; los registros del propio mandante hacen fe solo en su contra (Código Civil 1704) y valen como presunción (1712; CPC 426). |
| "Registro inalterable" | No está construido: no hay solo-inserción, cadena de huellas ni fechado externo (ficha 06, FIR5). |
| "Sin el certificado la empresa principal podría tener que responder" | Sugiere que con certificado no responde; el art. 183-B hace responder con o sin certificado. |
| "Certificado", "acreditado" o "verificado" para algo que emite la plataforma | Es una lectura de documentos, no una certificación. |
| "Una persona lo revisará" (sin plazo ni dueño) | No hay plazo ni persona responsable fijados. |
| "La plataforma no responde por ningún error", "usted renuncia a todo reclamo" | Pretende eximir de dolo o culpa grave, que la ley no permite (Código Civil 44 y 1465). |
| "Cumple la ley", "trabajador en regla", "está en regla" | Es una lectura de documentos y no un juicio de legalidad. |
| "Firma válida", "firma legal", "vale igual que el papel" | No está confirmado por el abogado; la firma actual es simulada y simple. |
| "Si no está de acuerdo, el contratista puede objetar el resultado del trabajador en la plataforma" | No hay botón para objetar un resultado individual (solo las reglas del contrato marco, con `objetarReglas`). |
| "Los mensajes y el control de acceso funcionan" (fuera de la demostración) | Están simulados. |

## Relacionado

- [[08-contrato-marco-y-alcance-de-la-plataforma]]
- [[07-datos-personales]]
- [[06-firma-electronica-y-prueba]]
- [[2026-12-19-auditoria-de-fichas]]
- [[bienvenida-trabajador]]
- [[consentimiento-firma-electronica]]
- [[README]]
