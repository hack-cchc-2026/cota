# Vocabulario de faenas

Qué oficios cubren qué faena, con las formas en que aparecen escritos en los contratos y
como se dicen en la obra. Sirve para responder una sola pregunta: **¿la función del
contrato del trabajador cubre la faena del contrato marco?**

La comparación se hace sin tildes y sin distinguir mayúsculas. Basta que la función
contenga uno de los oficios de la lista.

## Pintura

Es la faena del contrato marco de Torre B. Incluye preparación de superficies (lijado,
empaste, sellado), pintura interior y exterior, barniz y esmalte, y retoques.

| Oficio | También se escribe o se dice | Cubre pintura |
|---|---|---|
| Maestro pintor | pintor, pintora, maestra pintora, maestro de pintura, pintor de terminaciones, pintor de fachadas | Sí |
| Maestro de primera (pintura) | maestro de primera especialidad pintura, maestro primera pintor, M1 pintura | Sí |
| Ayudante de pintor | ayudante de pintura, ayudante pintor, medio maestro pintor | Sí |
| Empastador | maestro empastador, empastadora, enlucidor de pasta, yesero empastador | Sí |
| Barnizador | maestro barnizador, lacador | Sí |
| Lijador | lijadora, preparador de superficies | Sí |

## Funciones que no alcanzan para saber

Están bien escritas, pero no dicen a qué viene la persona. El agente no las da por buenas
ni las rechaza: observa y pide un anexo que precise la función.

| Función | También se escribe o se dice | Qué se pide |
|---|---|---|
| Jornal | jornalero, jornales, trabajos varios, labores varias, obrero | Anexo que precise la función, por ejemplo «ayudante de pintura» |
| Maestro de primera, sin especialidad | maestro primera, M1 | Anexo que diga la especialidad |
| Maestro de terminaciones | terminaciones, maestro terminador | Anexo que diga si es pintura |
| Ayudante, sin más | ayudante de obra, ayudante general | Anexo que diga de qué oficio |

## Oficios de otras faenas

No cubren pintura. Si llegan con el contratista de pintura, el agente pregunta qué vienen
a hacer antes de redactar nada.

| Faena | Oficios y variantes |
|---|---|
| Enfierradura | enfierrador, fierrero, maestro enfierrador, ayudante de enfierrador |
| Moldaje | carpintero de moldaje, moldajero, carpintero de obra gruesa |
| Hormigón | concretero, hormigonero, albañil de obra gruesa |
| Albañilería y estuco | albañil, estucador, maestro estucador |
| Tabiquería | tabiquero, instalador de volcanita, yesero cartonero |
| Cerámica y revestimientos | ceramista, maestro ceramista, instalador de porcelanato |
| Instalaciones | gásfiter, eléctrico, electricista, maestro sanitario |
| Aseo | aseador, personal de aseo, limpieza de obra |

## Para el código

La tabla que usa `lib/reglas/` (`cubreFaena`) sale de la sección «Pintura». En el formato
que espera hoy:

```
nombre:  pintura
oficios: pintor, pintora, maestro de pintura, ayudante de pintura, empastador,
         empastadora, barnizador, lacador, lijador, lijadora,
         preparador de superficies
```

«Maestro de primera» a secas no va en la lista: solo cubre si dice la especialidad.
