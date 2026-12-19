const enChile = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Santiago',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Fecha de Chile como AAAA-MM-DD, sin importar la zona del servidor. */
export function fechaEnChile(momento: Date = new Date()): string {
  return enChile.format(momento)
}

export function esFecha(texto: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false
  const fecha = new Date(`${texto}T00:00:00Z`)
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().startsWith(texto)
}

const larga = new Intl.DateTimeFormat('es-CL', {
  timeZone: 'UTC',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

/** «2026-12-15» como «martes 15 de diciembre», para los mensajes. */
export function fechaLarga(fecha: string): string {
  return larga.format(new Date(`${fecha}T00:00:00Z`)).replace(',', '')
}
