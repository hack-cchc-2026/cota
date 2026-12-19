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

const hora = new Intl.DateTimeFormat('es-CL', {
  timeZone: 'America/Santiago',
  hour: 'numeric',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** Hora de Chile como «7:21», para los mensajes. */
export function horaEnChile(momento: Date): string {
  return hora.format(momento).replace(/^0(?=\d)/, '')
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

const conAno = new Intl.DateTimeFormat('es-CL', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

/** «2027-04-30» como «30 de abril de 2027». */
export function fechaConAno(fecha: string): string {
  return conAno.format(new Date(`${fecha}T00:00:00Z`))
}

/** «2026-12-15» como «martes 15 de diciembre», para los mensajes. */
export function fechaLarga(fecha: string): string {
  return larga.format(new Date(`${fecha}T00:00:00Z`)).replace(',', '')
}
