import type { Locale } from './catalog'

export const locales: Locale[] = ['en', 'es']
export const isLocale = (s: string): s is Locale => (locales as string[]).includes(s)

const en = {
  brand: 'Marea Bay',
  nav: { stay: 'Stay', experiences: 'Experiences', manage: 'My booking', book: 'Book now' },
  hero: {
    eyebrow: 'Boutique hotel · Portland, Jamaica',
    title: 'Where the river meets the reef.',
    sub: 'Twenty rooms on a quiet cove, real-time availability, and adventures that start at your door.',
  },
  search: { checkIn: 'Check-in', checkOut: 'Check-out', guests: 'Guests', cta: 'Check availability', nights: (n: number) => `${n} night${n === 1 ? '' : 's'}` },
  rooms: { title: 'Rooms & villas', sub: 'Every room books in real time. What you see is what’s free.', from: 'from', night: 'night', upTo: (n: number) => `Up to ${n} guests`, view: 'View & book', left: (n: number) => (n === 0 ? 'Sold out' : n <= 2 ? `Only ${n} left` : `${n} available`), size: 'm²' },
  tours: { title: 'Experiences', sub: 'Small groups, local guides, live seat counts.', perPerson: 'per person', hours: (h: number) => `${h} hours`, seatsLeft: (n: number) => (n === 0 ? 'Full' : `${n} seats left`), pick: 'Pick a departure', level: 'Level' },
  results: { title: 'Your stay', change: 'Change dates', none: 'No rooms fit those dates and guests. Try other dates.', total: 'Total', taxes: 'incl. 10% taxes', select: 'Select', tooMany: (n: number) => `Fits up to ${n} guests`, live: 'Live availability · refreshes every 15 seconds' },
  calendar: { legend: { free: 'Available', low: 'Last rooms', full: 'Sold out' }, prev: 'Previous month', next: 'Next month', pickOut: 'Now pick your check-out date', pickIn: 'Pick your check-in date' },
  book: {
    steps: ['Your trip', 'Guest details', 'Review'], name: 'Full name', email: 'Email', guests: 'Guests', continue: 'Continue', back: 'Back', confirm: 'Confirm booking',
    demo: 'Concept demo: no payment is taken. Please use sample details, not real personal information.',
    payAtHotel: 'Nothing to pay now · pay at the hotel', summary: 'Summary', nightly: 'Nightly rates', subtotal: 'Subtotal', taxes: 'Taxes (10%)', total: 'Total',
    soldOut: 'Someone just took the last spot for these dates. Pick another option.', error: 'Something went wrong. Please try again.',
    done: 'You’re booked!', ref: 'Booking reference', saved: 'Save this reference. You can view or cancel the booking under “My booking”.', manage: 'Manage booking', home: 'Back to Marea Bay',
    invalid: 'Please check your name and email.', missing: 'This booking link is incomplete. Start again from a room or experience.',
  },
  manage: { title: 'My booking', sub: 'Enter your booking reference and the email you booked with.', ref: 'Booking reference', find: 'Find booking', notFound: 'We couldn’t find a booking with those details.', cancel: 'Cancel booking', cancelled: 'This booking is cancelled.', confirmCancel: 'Yes, cancel it', keep: 'Keep it', cancelNote: 'Free cancellation up to the day before arrival.' },
  footer: { concept: 'Marea Bay is a fictional hotel. A concept booking site designed and built by Taje Thomas.', built: 'Next.js · PostgreSQL (Neon) · Vercel' },
  langName: 'English',
}

const es: typeof en = {
  brand: 'Marea Bay',
  nav: { stay: 'Hospedaje', experiences: 'Experiencias', manage: 'Mi reserva', book: 'Reservar' },
  hero: {
    eyebrow: 'Hotel boutique · Portland, Jamaica',
    title: 'Donde el río se encuentra con el arrecife.',
    sub: 'Veinte habitaciones en una cala tranquila, disponibilidad en tiempo real y aventuras que empiezan en tu puerta.',
  },
  search: { checkIn: 'Llegada', checkOut: 'Salida', guests: 'Huéspedes', cta: 'Ver disponibilidad', nights: (n: number) => `${n} noche${n === 1 ? '' : 's'}` },
  rooms: { title: 'Habitaciones y villas', sub: 'Cada habitación se reserva en tiempo real. Lo que ves es lo que está libre.', from: 'desde', night: 'noche', upTo: (n: number) => `Hasta ${n} huéspedes`, view: 'Ver y reservar', left: (n: number) => (n === 0 ? 'Agotado' : n <= 2 ? `Solo quedan ${n}` : `${n} disponibles`), size: 'm²' },
  tours: { title: 'Experiencias', sub: 'Grupos pequeños, guías locales, cupos en vivo.', perPerson: 'por persona', hours: (h: number) => `${h} horas`, seatsLeft: (n: number) => (n === 0 ? 'Completo' : `Quedan ${n} cupos`), pick: 'Elige una salida', level: 'Nivel' },
  results: { title: 'Tu estadía', change: 'Cambiar fechas', none: 'Ninguna habitación coincide con esas fechas y huéspedes. Prueba otras fechas.', total: 'Total', taxes: 'incl. 10% de impuestos', select: 'Elegir', tooMany: (n: number) => `Capacidad máxima ${n} huéspedes`, live: 'Disponibilidad en vivo · se actualiza cada 15 segundos' },
  calendar: { legend: { free: 'Disponible', low: 'Últimas habitaciones', full: 'Agotado' }, prev: 'Mes anterior', next: 'Mes siguiente', pickOut: 'Ahora elige tu fecha de salida', pickIn: 'Elige tu fecha de llegada' },
  book: {
    steps: ['Tu viaje', 'Datos del huésped', 'Revisión'], name: 'Nombre completo', email: 'Correo electrónico', guests: 'Huéspedes', continue: 'Continuar', back: 'Atrás', confirm: 'Confirmar reserva',
    demo: 'Demo conceptual: no se cobra nada. Usa datos de ejemplo, no información personal real.',
    payAtHotel: 'Nada que pagar ahora · paga en el hotel', summary: 'Resumen', nightly: 'Tarifas por noche', subtotal: 'Subtotal', taxes: 'Impuestos (10%)', total: 'Total',
    soldOut: 'Alguien acaba de tomar el último cupo para esas fechas. Elige otra opción.', error: 'Algo salió mal. Inténtalo de nuevo.',
    done: '¡Reserva confirmada!', ref: 'Código de reserva', saved: 'Guarda este código. Puedes ver o cancelar la reserva en “Mi reserva”.', manage: 'Gestionar reserva', home: 'Volver a Marea Bay',
    invalid: 'Revisa tu nombre y correo.', missing: 'Este enlace de reserva está incompleto. Empieza de nuevo desde una habitación o experiencia.',
  },
  manage: { title: 'Mi reserva', sub: 'Ingresa tu código de reserva y el correo con el que reservaste.', ref: 'Código de reserva', find: 'Buscar reserva', notFound: 'No encontramos una reserva con esos datos.', cancel: 'Cancelar reserva', cancelled: 'Esta reserva está cancelada.', confirmCancel: 'Sí, cancelarla', keep: 'Mantenerla', cancelNote: 'Cancelación gratuita hasta el día anterior a la llegada.' },
  footer: { concept: 'Marea Bay es un hotel ficticio. Un sitio de reservas conceptual diseñado y desarrollado por Taje Thomas.', built: 'Next.js · PostgreSQL (Neon) · Vercel' },
  langName: 'Español',
}

export const dict = { en, es }
export type Dict = typeof en
export const t = (l: Locale) => dict[l]

export function money(n: number, l: Locale) {
  return new Intl.NumberFormat(l === 'es' ? 'es-419' : 'en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
}

export function longDate(d: string, l: Locale) {
  return new Date(d + 'T00:00:00Z').toLocaleDateString(l === 'es' ? 'es-419' : 'en-US', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
}
