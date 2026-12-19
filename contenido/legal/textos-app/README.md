---
tags: [legal, textos-app]
updated: 2026-12-19
---

# contenido/legal/textos-app/

Textos legales que ve la gente en la aplicación, reescritos después de la auditoría del 2026-12-19 para que solo afirmen lo que hoy cumple el código. Son propuestas de texto, no textos finales: todo lleva `[POR CONFIRMAR CON EL ABOGADO]`.

**Área dueña:** legal.

| Archivo | Quién lo ve | Qué es |
|---|---|---|
| `bienvenida-trabajador.md` | Trabajador, al entrar por su enlace | Dos tarjetas separadas: información sobre sus datos y firma desde el teléfono |
| `aviso-legal.md` | Constructora, contratista y trabajador | Qué hace y qué no hace la plataforma, y cómo se corrige un resultado |
| `consentimiento-firma-electronica.md` | Trabajador | Autorización previa para llevar la documentación laboral de forma electrónica |

Cada archivo termina con "No afirmar hasta que exista": frases que no deben aparecer en pantalla y por qué. Los corchetes se completan antes de usar un texto. Al adoptar uno, plataforma cambia `VERSION_DE_TEXTOS` en `lib/carpeta/textos.ts`.

Régimen de datos personales: hoy rige el texto anterior de la Ley 19.628. La Ley 21.719 rige desde el 2027-10-15.

## Relacionado

- [[README]]
- [[2026-12-19-auditoria-de-fichas]]
- [[07-datos-personales]]
- [[08-contrato-marco-y-alcance-de-la-plataforma]]
