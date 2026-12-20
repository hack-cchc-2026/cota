// Un archivo .zip sin comprimir, armado a mano para no sumar una dependencia: basta para
// entregar la carpeta de un contratista en una sola descarga.

const TABLA = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(contenido: Buffer): number {
  let c = 0xffffffff;
  for (const byte of contenido) c = TABLA[(c ^ byte) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function armarZip(archivos: { nombre: string; contenido: Buffer }[]): Buffer {
  const partes: Buffer[] = [];
  const indice: Buffer[] = [];
  let posicion = 0;
  for (const { nombre, contenido } of archivos) {
    const ruta = Buffer.from(nombre, "utf8");
    const crc = crc32(contenido);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    // El bit 11 dice que el nombre va en UTF-8: los nombres llevan tildes.
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(contenido.length, 18);
    local.writeUInt32LE(contenido.length, 22);
    local.writeUInt16LE(ruta.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(contenido.length, 20);
    central.writeUInt32LE(contenido.length, 24);
    central.writeUInt16LE(ruta.length, 28);
    central.writeUInt32LE(posicion, 42);
    partes.push(local, ruta, contenido);
    indice.push(central, ruta);
    posicion += local.length + ruta.length + contenido.length;
  }
  const largoDelIndice = indice.reduce((total, parte) => total + parte.length, 0);
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0);
  fin.writeUInt16LE(archivos.length, 8);
  fin.writeUInt16LE(archivos.length, 10);
  fin.writeUInt32LE(largoDelIndice, 12);
  fin.writeUInt32LE(posicion, 16);
  return Buffer.concat([...partes, ...indice, fin]);
}
