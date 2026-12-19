type ConDocumentos = { veredictoEn: Date | null; documentos: { creadoEn: Date; origen?: string }[] };

/** Hay documentos subidos después del último veredicto: el agente todavía no los revisa. */
export const estaEnRevision = ({ veredictoEn, documentos }: ConDocumentos) =>
  documentos.some(({ creadoEn, origen }) => origen !== "redactado" && (!veredictoEn || creadoEn > veredictoEn));
