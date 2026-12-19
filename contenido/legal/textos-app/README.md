---
tags: [legal, textos-app]
updated: 2026-12-19
---

# contenido/legal/textos-app/

Textos legales que ve la gente en la aplicación. Se escribieron después de la auditoría del 2026-12-19 y se llevaron al estándar de la Ley 21.719, por orden del abogado: la plataforma nace diseñada para ese nivel porque el mercado ya sube el suyo. Son propuestas de texto, no textos finales: todo lleva `[POR CONFIRMAR CON EL ABOGADO]`.

**Área dueña:** legal.

| Archivo | Quién lo ve | Qué es |
|---|---|---|
| `bienvenida-trabajador.md` | Trabajador, al entrar por su enlace | Dos tarjetas separadas: información completa sobre sus datos (responsable, para qué, base de licitud, destinatarios y transferencia, plazo, derechos, decisión automatizada) y firma desde el teléfono, aparte y opcional |
| `aviso-legal.md` | Constructora, contratista y trabajador | Qué hace y qué no hace la plataforma, cómo se calcula y se corrige un resultado, quién responde por los datos |
| `consentimiento-firma-electronica.md` | Trabajador | Autorización previa, separada y revocable para llevar la documentación laboral de forma electrónica |

## Regla de los textos

- **Cada frase de pantalla es verdadera con el código de hoy.** Los textos tienen el contenido del nivel 2027, pero lo que la plataforma aún no hace no se afirma.
- Cada archivo termina con "No afirmar hasta que exista": frases que no deben aparecer en pantalla, el motivo con el código de hoy y la tarea de construcción que las habilita. Al construirse la función, el área dueña avisa a legal y la frase pasa al texto de pantalla.
- Los corchetes se completan antes de usar un texto. Al adoptar uno, plataforma cambia `VERSION_DE_TEXTOS` en `lib/carpeta/textos.ts`.
- Régimen de datos personales: hoy rige el texto anterior de la Ley 19.628. La Ley 21.719 rige desde el 2027-10-15 (Ley 21.855). Toda cita de la ley nueva lleva "(vigencia desde el 15 de octubre de 2027)". Ningún texto dice "la ley exige" ni "cumplimos la Ley 21.719" como hecho presente.
- Vocabulario: "bases de licitud", comillas rectas, sin rayas largas.

## Qué construir para poder afirmar cada frase

Las tareas T1 a T8 son las ocho prioridades de [[09-datos-personales-estandar-2027]] (sección "Qué construir primero"). Las X1 a X13 salen de las tablas "No afirmar hasta que exista" de los tres textos. Prioridad antes del cierre: **Alta** = debe estar para la demostración; **Media** = si alcanza el tiempo, o queda documentada como pendiente; **Baja** = después del cierre, queda documentada.

| ID | Frase que se podrá afirmar | Requisito | Área dueña | Archivo del repo | Prioridad antes del cierre |
|---|---|---|---|---|---|
| T1 | "Si sube un certificado de antecedentes, la plataforma lo rechaza y no lo guarda" | Quitar el tipo del formulario; filtro local por contenido antes de guardar y antes del modelo; rechazo y eliminación en la misma subida; cuarentena para lo dudoso; la bitácora registra solo el hecho (EST5) | Plataforma y agente | `agente/resguardo.ts`, `agente/lecturas.ts`, `lib/reglas/texto.ts`, `lib/documentos.ts`, `app/contratista/cargar` | Alta (1 de 8) |
| T2 | "Solo pedimos los datos que usamos"; "la constructora ve solo lo que necesita" | Quitar banco, tipo y número de cuenta; pedir solo el anverso de la cédula y eliminar la imagen al decidir el contratista; filtrar en permisos la cédula, las filas de otras obras, el comentario libre y la IP (EST1) | Plataforma | `prisma/schema.prisma` (`DatosContratacion`), `app/trabajador/contratacion/page.tsx`, `lib/permisos/index.ts`, `agente/resguardo.ts`, `agente/lecturas.ts` | Alta (2 de 8) |
| T3 | "Los registros de la plataforma no se pueden modificar" | Bitácora de solo agregar y encadenada por huella; reemplazar el `upsert` de `avisarAlEmpleador`; sin datos personales innecesarios (EST8) | Plataforma | `prisma/schema.prisma` (`Bitacora`), `app/agente/bitacora/route.ts`, `app/trabajador/acciones.ts` | Alta (3 de 8) |
| T4 | "Una persona revisó el resultado antes de decidir"; "cada resultado tiene su explicación"; "usted puede pedir que una persona lo revise" | Mostrar documento y cita antes del resultado o registrar qué abrió la persona; motivo obligatorio al discrepar; medición de aprobación sin cambios y de tiempo hasta aprobar; explicación en una frase por resultado (EST4) | Plataforma y producto | `lib/correcciones/index.ts`, `prisma/schema.prisma` (`Correccion`), bandeja del administrativo (ubicación por confirmar con producto), `agente/instrucciones/00-rol-y-limites.md` | Alta (4 de 8) |
| T5 | "Le respondemos en [plazo]"; "puede ver sus datos y pedir su corrección o eliminación desde aquí" | Folio, acuse inmediato, responsable y plazo por cada "No calza" y cada solicitud; pantalla "Mis datos" con acceso, corrección, eliminación (explicando cuándo no procede) y revisión humana; bloqueo del dato en disputa si el trabajador lo pide (EST9) | Plataforma y producto | `app/trabajador/dias/page.tsx`, `app/trabajador/datos/page.tsx`, `app/trabajador/acciones.ts`, `lib/permisos/index.ts` | Media (5 de 8) |
| T6 | "Política de privacidad completa, con fecha y versión: [enlace]"; "dos tarjetas separadas, sin casillas marcadas" | Política pública versionada (art. 14 ter, vigencia desde el 15 de octubre de 2027) con responsable, contacto, bases de licitud, destinatarios, transferencia, plazo, derechos y decisiones automatizadas; aviso corto con enlace; registro de versión de cada aceptación (EST2 y EST3) | Legal y producto | `app/trabajador/bienvenida/page.tsx`, `lib/carpeta/textos.ts`, `prisma/schema.prisma` (`Consentimiento`), `contenido/legal/textos-app/bienvenida-trabajador.md` | Alta (6 de 8) |
| T7 | "Conservamos sus datos hasta [plazo]; después, una persona autoriza su eliminación" | Plazos por clase de dato fijados por el abogado; fecha de eliminación al cerrar una carpeta; trabajo mensual que propone y una persona que autoriza; constancia sin contenido; la bitácora seudonimiza al vencer el plazo (EST7) | Plataforma, agente y legal (plazos) | `agente/instrucciones/10-cierre.md`, `prisma/schema.prisma` | Media (7 de 8) |
| T8 | "La plataforma trata sus datos por encargo, con contrato"; "la transferencia al proveedor está amparada"; "hay una evaluación de impacto base" | Borrador de contrato de encargo con cadena de subencargo (art. 15 bis); autorización específica y escrita del proveedor del modelo; instrumento de garantías para la transferencia (art. 27); evaluación de impacto base (art. 15 ter); vigencia desde el 15 de octubre de 2027 (EST6 y EST10) | Legal | Archivos nuevos en `contenido/legal/` (contrato de encargo y evaluación de impacto) | Media (8 de 8, sin código) |
| X1 | "Puede retirar la firma electrónica desde aquí, sin costo" | Botón de retiro en la misma pantalla de la aceptación, registro del retiro con fecha y firma en papel desde ese momento | Plataforma | `app/trabajador/acciones.ts` (`firmarEnPapel`), `app/trabajador/bienvenida/page.tsx` | Alta |
| X2 | "Le enviamos una copia de cada documento a su correo personal" | Exigir el correo para aceptar la firma electrónica y enviar la copia de verdad (hoy solo se anota) | Plataforma | `app/trabajador/acciones.ts` (`firmar`), `prisma/schema.prisma` (`copiaEnviadaA`, `copiaEnviadaEn`) | Media |
| X3 | "La firma identifica a quien firma" | Segundo factor antes de firmar y enlace no reenviable o con vencimiento corto (ficha 06, FIR1) | Plataforma | `app/trabajador/acciones.ts`, autenticación del enlace (ubicación por confirmar con plataforma) | Media |
| X4 | "La Dirección del Trabajo puede consultar sus documentos" | Consulta directa por RUT del empleador y medida de seguridad para la fiscalización (ficha 06, FIR2) | Producto y legal | Por definir con producto | Baja |
| X5 | "Su empleador no puede aceptar ni firmar por usted" | Impedir que el contratista acepte o firme con el enlace del trabajador, o exigir mandato expreso y firma en papel (ficha 06, FIR3; EST2) | Plataforma | `app/trabajador/acciones.ts`, `lib/permisos/index.ts` | Media |
| X6 | "Sus datos están protegidos"; "le avisamos si hay una filtración" | Cifrado en reposo y en tránsito, acceso por rol, registro de lecturas de documentos sensibles, prueba de restauración; protocolo escrito de brechas con aviso al responsable (EST8) | Plataforma y legal | `prisma/schema.prisma`, `lib/permisos/index.ts`, protocolo nuevo en `contenido/legal/` | Media |
| X7 | "Escriba a [correo] para ejercer sus derechos" | Responsable de datos designado y correo de contacto operativo, atendido por una persona | Legal | Completa los corchetes de los tres textos | Alta |
| X8 | "El proveedor no guarda ni usa sus documentos"; "sus datos no se entregan a nadie más" | Verificar las condiciones del proveedor del modelo (país, retención, uso para entrenamiento) y de los demás proveedores (alojamiento) antes del primer piloto con datos reales | Legal y plataforma | `agente/lector.ts`, contrato con el proveedor | Alta (verificación) |
| X9 | "El contratista adhirió a los términos de la plataforma" | Adhesión del contratista a los términos de uso en su primer ingreso, con el contenido del art. 15 bis (ficha 08, PLA4; EST6) | Legal y plataforma | Nuevo en `contenido/legal/`; pantalla de primer ingreso | Baja |
| X10 | "También puede firmar el reglamento interno y la entrega de elementos de protección desde el teléfono" | Reconciliar las fichas 04 y 06 sobre el reglamento (art. 156) y decidir qué documentos entran a la firma electrónica | Legal | `contenido/legal/normas/04-seguridad-accidentes-licencias.md`, `contenido/legal/normas/06-firma-electronica-y-prueba.md` | Media |
| X11 | "El contratista puede objetar el resultado de un trabajador en la plataforma" | Botón para objetar un resultado individual, con aviso a la constructora (hoy solo `objetarReglas` sobre el contrato marco) | Producto y plataforma | Pantalla del contratista (ubicación por confirmar con producto) | Baja |
| X12 | "Los mensajes, el control de acceso y las planillas funcionan" | Dejar de simularlos: integraciones reales | Producto y plataforma | Por definir con producto | Baja |
| X13 | "La firma es válida"; "es su autorización por escrito" | Decisión del abogado sobre validez de la firma simple y sobre si la aceptación en pantalla cumple "por escrito" (art. 4 antiguo) y consta en el contrato o anexo; cláusula del anexo | Legal | `contenido/legal/textos-app/consentimiento-firma-electronica.md` | Alta (decisión) |

## Relacionado

- [[README]]
- [[09-datos-personales-estandar-2027]]
- [[2026-12-19-auditoria-de-fichas]]
- [[07-datos-personales]]
- [[08-contrato-marco-y-alcance-de-la-plataforma]]
- [[bienvenida-trabajador]]
- [[aviso-legal]]
- [[consentimiento-firma-electronica]]
