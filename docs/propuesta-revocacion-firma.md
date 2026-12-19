# Propuesta: revocar la firma desde el teléfono y qué se afirma de la copia al correo

Estado: propuesta escrita por legal, sin aplicar. Toca `prisma/schema.prisma` (plataforma) y
`app/trabajador/`, así que la decide plataforma.

## Lo que existe hoy

- `Consentimiento` (`prisma/schema.prisma`, línea 392): una fila por aceptación, con `tipo`
  (`firma_electronica` o `privacidad`), `versionTexto`, `aceptadoEn` y `evidencia`. No tiene
  campo de revocación y la acción `aceptar` de `app/trabajador/acciones.ts` solo crea filas.
- `firmar` solo pregunta si existe alguna fila `firma_electronica`
  (`db.consentimiento.findFirst({ where: { trabajadorId, tipo: "firma_electronica" } })`).
  No mira la versión del texto ni si después cambió de opinión.
- `firmarEnPapel` pone `Solicitud.modalidadFirma = "papel"`, pero `firmar` no lo mira: un
  trabajador que eligió papel igual puede firmar desde el teléfono, y no se anula lo aceptado.
- La copia al correo: `FirmaElectronica.copiaEnviadaA` y `copiaEnviadaEn` se llenan al firmar
  (`app/trabajador/acciones.ts`, función `firmar`) si el trabajador dio un correo. No se envía
  nada, y la fecha `copiaEnviadaEn` queda escrita como si se hubiera enviado. La pantalla
  `app/trabajador/firmar/page.tsx` sí avisa que el envío es simulado.
- El texto de consentimiento (`lib/carpeta/textos.ts`) promete "recibes una copia en tu carpeta
  y en tu correo", pero el correo es opcional: basta teléfono o correo (`guardarDatos`).

## Qué no se puede afirmar todavía

1. Que el trabajador puede retirar su aceptación en cualquier momento.
2. Que la copia llega al correo personal: hoy es una marca simulada, y sin correo no hay copia.

## Cambio de esquema propuesto

```prisma
model Consentimiento {
  // ... campos actuales
  // Cuándo el trabajador retiró su aceptación. Lo firmado antes no se toca.
  revocadoEn DateTime?
}

model FirmaElectronica {
  // ... campos actuales
  // Verdadero si el envío de la copia fue de verdad. Mientras sea simulado, queda en falso.
  copiaSimulada Boolean @default(true)
}
```

Con `prisma db push` basta. Las filas existentes quedan con `revocadoEn` vacío y la copia como
simulada.

## Acción propuesta

En `app/trabajador/acciones.ts`:

```ts
/** El trabajador retira una aceptación. Lo que firmó antes sigue valiendo. */
export async function revocar(tipo: TipoConsentimiento) {
  const { quien, nombre } = await exigirTrabajador();
  await conRechazo("/trabajador/bienvenida", async () => {
    if (!TIPOS_DE_CONSENTIMIENTO.includes(tipo)) throw new RechazoDeLaCarpeta("no_existe");
    const { trabajadorId } = quien;
    const asignacion = await suAsignacion(trabajadorId);
    await db.$transaction(async (tx) => {
      const { count } = await tx.consentimiento.updateMany({
        where: { trabajadorId, tipo, revocadoEn: null },
        data: { revocadoEn: new Date() },
      });
      if (count === 0) return;
      if (tipo === "firma_electronica" && asignacion?.solicitud) {
        await tx.solicitud.update({ where: { id: asignacion.solicitud.id }, data: { modalidadFirma: "papel" } });
      }
      if (asignacion) {
        await tx.bitacora.create({
          data: {
            obraId: asignacion.contratoMarco.obraId,
            actor: "trabajador",
            trabajadorId,
            accion: "revocar_consentimiento",
            contratoMarcoId: asignacion.contratoMarcoId,
            asignacionId: asignacion.id,
            entrada: { tipo },
          },
        });
        await avisarAlEmpleador(tx, asignacion, {
          asunto: `${nombre} ya no quiere firmar desde el teléfono`,
          texto: "Desde ahora sus documentos se firman en papel. Lo que ya firmó sigue valiendo.",
          clave: `revoco:${tipo}:${trabajadorId}:${Date.now()}`,
        });
      }
    });
  });
}
```

Cambios mínimos alrededor:

1. `firmar`: el control pasa a `findFirst({ where: { trabajadorId, tipo: "firma_electronica", revocadoEn: null } })`.
2. `lib/carpeta/index.ts`: al calcular `aceptado`, ignorar las filas con `revocadoEn`.
3. `app/trabajador/bienvenida/page.tsx`: un botón "Dejar de firmar desde el teléfono" donde hoy
   aparece la aceptación hecha, que llama a `revocar`.
4. `lib/permisos/index.ts`: agregar `revocar_consentimiento` a `ENTRE_TRABAJADOR_Y_EMPLEADOR`
   (la constructora no ve ese hecho, igual que `aceptar_consentimiento`).
5. En `aceptar`, el control `yaAcepto` debe ignorar las filas revocadas, para que pueda volver
   a aceptar con una fila nueva.
6. Los documentos que estaban enviados a firma y sin firmar quedan esperando la firma en papel:
   el administrativo los ve igual y los firma el empleador en papel.

## La copia al correo

- Cambiar el texto de `lib/carpeta/textos.ts` a "recibes una copia en tu carpeta y, si diste un
  correo, también en tu correo", hasta que el envío sea real.
- Guardar `copiaEnviadaEn` solo cuando el envío sea real; mientras sea simulado, solo
  `copiaEnviadaA` y `copiaSimulada = true`.
- Decisión del abogado pendiente: si para firmar desde el teléfono se exige correo personal. Si
  se exige, `firmar` rechaza con una falla nueva cuando `trabajador.email` está vacío.

## Pruebas que acompañan el cambio

- `firmar` rechaza con falla `falta_aceptar` si la única aceptación está revocada.
- `revocar` deja una fila en la bitácora y no toca las firmas ya hechas.
- La constructora no ve `revocar_consentimiento` en la bitácora (se agrega a la prueba de
  `lib/permisos/permisos.test.ts`).

Duda legal de fondo: "Firma en el teléfono", sección 15 de `CLAUDE.md`.
