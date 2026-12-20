# Carpeta de ejemplo para la demo

Tres trabajadores inventados de Pinturas Soto para Edificio Torre B, con una subcarpeta cada
uno. Sirve para mostrar «Subir carpeta de trabajadores» desde el chat del contratista.

| Trabajador | RUT | Qué trae | Qué debería decir el agente |
|---|---|---|---|
| Felipe Carvajal Mora | 16.482.915-4 | Contrato de trabajo y los tres papeles del legajo | apto |
| Ignacio Salazar Peña | 17.935.624-4 | Contrato de trabajo, derecho a saber y reglamento interno | observado: falta la entrega de elementos de protección personal |
| Bastián Orellana Fuentes | 18.274.639-8 | Contrato de trabajo y los tres papeles, pero el contrato es para otra obra (Condominio Parque Sur) y no trae anexo de traslado | no apto: el lugar de trabajo no es esta obra |

El veredicto esperado es criterio de obra; lo confirma legal, como en `examen/casos/`.

## Cómo usarla

1. Entrar como Luis Soto Bravo (contratista) y, en el chat de la obra, tocar «Subir carpeta de
   trabajadores». Lleva a «Cargar una carpeta».
2. Elegir Edificio Torre B y soltar los once archivos `.txt` de las tres subcarpetas, o el archivo `carpeta-ejemplo.zip` que está al lado y trae lo mismo. La
   pantalla recibe archivos, no la carpeta entera suelta: también se puede arrastrar la carpeta completa o subir el `.zip`. Cada archivo lleva el nombre del trabajador
   para que no se pisen.
3. El agente lee cada archivo, lo asigna a su trabajador por el nombre y el RUT que trae, y
   muestra el resumen. Los tres son nuevos: propone crearlos.
4. Al confirmar, corre la revisión de siempre y deja el aviso, que aparece en el chat.

Todos los datos son inventados. Ningún archivo trae nacionalidad, salud ni antecedentes.

## Un legajo completo en un solo PDF

`Legajo completo en un solo PDF - Felipe Carvajal Mora.pdf` trae los cuatro papeles de Felipe
Carvajal en un solo archivo, una página por papel, como cuando un contratista escanea todo
junto. Sirve para probar si el agente separa los documentos de un mismo archivo. Hoy no lo
hace: trata cada archivo como un solo documento.
