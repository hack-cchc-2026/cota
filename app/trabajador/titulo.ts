const TITULO_DEL_PAPEL: Record<string, string> = {
  derecho_a_saber: "Derecho a saber",
  elementos_de_proteccion_personal: "Entrega de elementos de protección personal",
  reglamento_interno: "Entrega del reglamento interno",
  examen_altura: "Examen de altura",
};
const TITULO_DEL_TIPO: Record<string, string> = { contrato_trabajo: "Contrato de trabajo", anexo: "Anexo de contrato" };

/** Un archivo escaneado se llama «scan_0003.pdf»: al trabajador se le dice qué papel es. */
export function tituloDelDocumento({ nombre, papel, tipo }: { nombre: string; papel: string | null; tipo: string }) {
  if (!/\.[a-z0-9]{2,4}$/i.test(nombre)) return nombre;
  return (papel && TITULO_DEL_PAPEL[papel]) || TITULO_DEL_TIPO[tipo] || "Documento";
}
