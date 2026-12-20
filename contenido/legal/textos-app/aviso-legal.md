---
tags: [legal, textos-app, aviso-legal]
updated: 2026-12-19
---

# Aviso legal de la plataforma (propuesta de texto, estándar 2027)

**Propuesta de texto, no texto final. [POR CONFIRMAR CON EL ABOGADO]** Reescribe PLA3 (ficha 08) después de la auditoría del 2026-12-19 y lo lleva al estándar de la Ley 21.719 (vigencia desde el 15 de octubre de 2027), que el abogado ordenó como diseño de partida. Hoy rige la Ley 19.628 en su texto antiguo. Cada frase de pantalla es verdadera con el código de hoy; lo que la plataforma aún no hace está al final, en "No afirmar hasta que exista", con el motivo y la tarea de construcción (T1 a T8 y X1 a X13, definidas en [[README]]). Se apoya en [[09-datos-personales-estandar-2027]] (EST3, EST4, EST6, EST8, EST10).

## Dónde va

- Aviso común: pie de cada pantalla (versión corta, primera frase y enlace) y pantalla completa en el primer ingreso de cada persona.
- Una línea propia para cada rol, en su pantalla de inicio.
- Recuadro de demostración: visible mientras la plataforma use datos inventados.
- Español neutro, de "usted". Sin jerga: decir "resultado" y "observación", no "veredicto" ni "hallazgo".

## Aviso común (constructora, contratista y trabajador)

> **Antes de usar la plataforma**
>
> **Qué hace.** La plataforma lee documentos, los compara con las reglas de la obra y propone un resultado. No aprueba ingresos, no aplica multas ni retenciones y no decide sobre contratos de trabajo ni despidos. Esas decisiones las toma una persona.
>
> **Qué no es.** El resultado es una ayuda de revisión. No reemplaza la asesoría de un abogado ni los documentos que exige la ley. La plataforma puede equivocarse: compare siempre con el documento original.
>
> **Cómo se calcula.** Un programa compara lo que dicen los documentos con las reglas de la obra. Cada resultado se muestra con la cita del documento que lo sostiene. Para leer los documentos, el programa los envía a un servicio de un tercero, fuera de Chile. El detalle está en "Cómo se usan sus datos".
>
> **Cómo se corrige un resultado.** Una persona de la constructora (administrador de obra o administrativo de obra) puede cambiar el resultado y debe escribir el motivo. Queda anotado quién lo cambió, cuándo y por qué, y ese motivo se usa como criterio de esa obra en las revisiones siguientes.
>
> **Quién responde por los datos.** Cada empresa responde por los datos que decide tratar: el contratista, por los de sus trabajadores; la constructora, por los que usa para verificar su obra. La plataforma los guarda y los lee para ambas. Contacto para temas de datos: [correo del responsable de datos, por definir].
>
> **Sobre el registro.** La plataforma anota lo que hizo el programa y lo que decidió cada persona. Ese registro es una ayuda de control interno: no es un certificado y no reemplaza los documentos firmados.
>
> Usar la plataforma no cambia las obligaciones que la ley impone a la constructora ni al contratista.

## Línea para la constructora (administrador y administrativo de obra)

> Antes de aprobar un ingreso o de decidir una amonestación, una multa o una retención, abra el documento y revise la cita que se muestra. El resultado del programa aparece ya puesto: no lo acepte sin revisarlo. La decisión es suya.
>
> Si usted cambia un resultado, escriba el motivo con claridad: queda anotado y se usa como criterio de la obra. Usted ve datos personales de trabajadores de sus contratistas: úselos solo para verificar el cumplimiento en la obra.

## Línea para el contratista

> Las observaciones son propuestas de revisión. Para corregir un papel, cargue el documento corregido y la plataforma lo revisa de nuevo. Si no está de acuerdo con una regla que se leyó del contrato marco, puede escribirlo en la pantalla del contrato: le llega como alerta a la constructora. Si no está de acuerdo con una observación sobre un trabajador, hable con la constructora: solo una persona de ella puede cambiar ese resultado.
>
> Los datos que usted sube son de sus trabajadores, y usted responde por ellos. Suba solo los documentos que se piden. No suba certificado de antecedentes ni diagnósticos médicos: la plataforma no los necesita.

## Línea para el trabajador

> Aquí puede ver sus documentos y los días que le registraron. Si un día no calza, marque "No calza" y cuente lo que pasó: el aviso le llega a la constructora. Esta plataforma no reemplaza su contrato ni sus derechos. Un programa propone resultados sobre sus documentos, pero su ingreso lo decide una persona. Puede pedir que una persona revise lo que le afecte: escriba a [correo del responsable de datos, por definir] o hable con su empleador. Para saber cómo se usan sus datos y cuáles son sus derechos, lea "Cómo se usan sus datos" en su carpeta.

## Solo en la demostración (recuadro visible)

> **Demostración.** La firma, el envío de la copia al correo, los mensajes, el control de acceso y las planillas son simulados. Las personas, las empresas y los datos son inventados. La firma de esta demostración no sirve como firma de un contrato de trabajo.

## Notas para el equipo (no van en pantalla)

- **Quién corrige:** `corregir_veredicto` lo tienen el administrador y el administrativo de obra (`lib/permisos/index.ts`); el contratista no. Exige un motivo y guarda la corrección ligada a la obra, que el agente lee después como criterio. El administrador puede retirar un criterio (`retirar_criterio`). Por eso el aviso dice quién corrige y que el motivo pasa a ser criterio de la obra.
- **Sesgo de anclaje:** la bandeja muestra el veredicto ya puesto. La línea para la constructora lo dice a propósito, porque la ficha 07 (DAT5) y EST4 advierten que "una persona decide" no se sostiene si la persona aprueba sin revisar. Para que sea demostrable hace falta la tarea T4 (documento y cita primero, motivo obligatorio al discrepar, medición de aprobación sin cambios).
- **Medición de la aprobación sin cambios:** es un tratamiento de datos de la persona de la constructora y debe informársele (EST4). Cuando la medición exista (T4), agregar a la línea para la constructora: "La plataforma anota cuántos resultados aprueba usted sin cambios y cuánto demora en aprobarlos. Se usa para calibrar el programa, no para evaluar a las personas." [POR CONFIRMAR CON EL ABOGADO: finalidad y aviso.]
- **Roles:** el aviso describe el rol de cada empresa sin decir "encargo" ni "subencargo", porque no hay contrato de encargo ni cadena de subencargo (EST6, tarea T8). Antes de usar la plataforma con datos reales hace falta ese contrato, la autorización escrita del proveedor del modelo, un instrumento de garantías para la transferencia y una evaluación de impacto base para cada cliente (art. 15 ter, vigencia desde el 15 de octubre de 2027; EST10).
- **El registro:** el aviso lo describe como ayuda de control interno y no como constancia. La bitácora hoy es una tabla común y se puede modificar (ficha 06, FIR5; auditoría, hallazgo de código sobre `avisarAlEmpleador`). Su valor de 2027 es acreditar medidas de seguridad, no probar hechos a favor del mandante (EST8).
- **Dolo y culpa grave:** este aviso no contiene limitación ni renuncia de responsabilidad. Si el equipo quiere una limitación (tope, exclusión de daños indirectos), va en los términos de uso entre la constructora y quien opere la plataforma (PLA4), nunca en una pantalla, y con la excepción expresa de dolo y culpa grave (Código Civil arts. 44 y 1465; interpretación contra quien redactó, art. 1566). Un tope de "lo pagado en 12 meses" vale $0 en un piloto gratuito (auditoría, PLA4).
- **El aviso no sustituye** la información de privacidad ni la autorización de firma electrónica: van aparte ([[bienvenida-trabajador]], [[consentimiento-firma-electronica]]).
- **Régimen de datos:** este archivo no cita la Ley 21.719 como exigible. Rige hoy el texto anterior de la Ley 19.628; el texto nuevo rige desde el 15 de octubre de 2027.

## No afirmar hasta que exista

| Frase que NO va | Motivo (con el código de hoy) | Qué construir |
|---|---|---|
| "La constructora queda protegida", "cubierta", "exenta", "libre de responsabilidad" | Ni el registro ni la revisión de la plataforma excluyen la responsabilidad del mandante (arts. 183-B, 183-C y 183-D del Código del Trabajo, ficha 08 PLA1, confirmada por la auditoría). | No aplica (es falsa) |
| "Si el agente dijo que estaba en regla, la responsabilidad es del contratista" | Prohibida por ficha 08. No está confirmada por el abogado (`CLAUDE.md`, sección 15). | No aplica |
| "Queda constancia", "queda como prueba", "evidencia legal", "respaldo judicial" | La bitácora es mutable y sin sello externo; los registros del propio mandante hacen fe solo en su contra (Código Civil 1704) y valen como presunción (1712; CPC 426). | T3 (acredita medidas, no prueba a favor del mandante) |
| "Registro inalterable", "los registros no se pueden modificar" | No está construido: no hay solo-inserción, cadena de huellas ni fechado externo (ficha 06, FIR5; EST8). | T3 |
| "Una persona revisó cada resultado", "la decisión es siempre humana" | La bandeja muestra el resultado ya puesto, no se registra qué abrió la persona antes de aprobar y no hay motivo obligatorio al discrepar. Además, el programa redacta correcciones y avisa por sí solo. | T4 |
| "Cada resultado tiene su explicación", "puede pedir una explicación o una revisión desde la plataforma" | Hay cita, pero no una explicación en una frase ni la ruta "pedir revisión de una persona"; el trabajador no ve su resultado. | T4 y T5 |
| "Una persona lo revisará" (sin plazo ni dueño) | No hay plazo ni persona responsable fijados. | T5 |
| "Medimos la calidad de la revisión para mejorar el programa" (antes de que exista) | No existe la medición de aprobación sin cambios ni el aviso a la persona medida. | T4 |
| "La plataforma trata los datos por encargo de cada empresa", "con contrato de encargo" | No hay contrato de encargo ni cadena de subencargo (EST6). | T8 |
| "Evaluación de impacto de protección de datos disponible" | No existe el documento (EST10). | T8 |
| "Sus datos están protegidos", "seguros", "cifrados" | No hay una medida verificada que respalde la frase. Decir qué se hace. | X6 |
| "Si hay una filtración se avisa a las personas afectadas" | No hay protocolo de brechas escrito. | X6 |
| "Sin el certificado la empresa principal podría tener que responder" | Sugiere que con certificado no responde; el art. 183-B hace responder con o sin certificado. | No aplica (es falsa) |
| "Certificado", "acreditado" o "verificado" para algo que emite la plataforma | Es una lectura de documentos, no una certificación. | No aplica |
| "La plataforma no responde por ningún error", "usted renuncia a todo reclamo" | Pretende eximir de dolo o culpa grave, que la ley no permite (Código Civil 44 y 1465). | No aplica |
| "Cumple la ley", "trabajador en regla", "está en regla", "cumple la Ley 21.719" | Es una lectura de documentos y no un juicio de legalidad. Rige el texto anterior de la Ley 19.628. | No aplica |
| "Firma válida", "firma legal", "vale igual que el papel" | No está confirmado por el abogado; la firma actual es simulada y simple. | X13 |
| "Si no está de acuerdo, el contratista puede objetar el resultado del trabajador en la plataforma" | No hay botón para objetar un resultado individual (solo las reglas del contrato marco, con `objetarReglas`). | X11 |
| "Los mensajes y el control de acceso funcionan" (fuera de la demostración) | Están simulados. | X12 |
| "Los datos de una obra no se usan en otra", "otros contratistas no ven nada suyo" como garantía de la plataforma | El filtro de permisos es provisorio y no se auditó por columna; el agente no tiene una prueba de aislamiento entre obras. | T2 |

## Relacionado

- [[09-datos-personales-estandar-2027]]
- [[08-contrato-marco-y-alcance-de-la-plataforma]]
- [[07-datos-personales]]
- [[06-firma-electronica-y-prueba]]
- [[2026-12-19-auditoria-de-fichas]]
- [[bienvenida-trabajador]]
- [[consentimiento-firma-electronica]]
- [[README]]
