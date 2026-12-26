import type { Locale } from './catalog'

export const locales: Locale[] = ['en', 'es']
export const isLocale = (s: string): s is Locale => (locales as string[]).includes(s)

const en = {
  brand: 'Marea Bay',
  nav: { stay: 'Stay', experiences: 'Experiences', hotel: 'The hotel', manage: 'My booking', book: 'Book now' },
  hero: {
    eyebrow: 'Boutique hotel · Portland, Jamaica',
    title: 'Where the river meets the reef.',
    sub: 'Twenty rooms on a quiet cove, real-time availability, and adventures that start at your door.',
  },
  search: { checkIn: 'Check-in', checkOut: 'Check-out', guests: 'Guests', cta: 'Check availability', nights: (n: number) => `${n} night${n === 1 ? '' : 's'}` },
  rooms: { title: 'Rooms & villas', sub: 'Every room books in real time. What you see is what’s free.', from: 'from', night: 'night', upTo: (n: number) => `Up to ${n} guest${n === 1 ? '' : 's'}`, view: 'View & book', left: (n: number) => (n === 0 ? 'Sold out' : n <= 2 ? `Only ${n} left` : `${n} available`), size: 'm²' },
  tours: { title: 'Experiences', sub: 'Small groups, local guides, live seat counts.', perPerson: 'per person', hours: (h: number) => `${h} hours`, seatsLeft: (n: number) => (n === 0 ? 'Full' : `${n} seat${n === 1 ? '' : 's'} left`), pick: 'Pick a departure', level: 'Level' },
  results: { title: 'Your stay', change: 'Change dates', none: 'No rooms fit those dates and guests. Try other dates.', total: 'Total', taxes: 'incl. 10% taxes', select: 'Select', tooMany: (n: number) => `Fits up to ${n} guest${n === 1 ? '' : 's'}`, live: 'Live availability · refreshes every 15 seconds' },
  calendar: { legend: { free: 'Available', low: 'Last rooms', full: 'Sold out' }, prev: 'Previous month', next: 'Next month', pickOut: 'Now pick your check-out date', pickIn: 'Pick your check-in date' },
  book: {
    steps: ['Your trip', 'Guest details', 'Review'], name: 'Full name', email: 'Email', guests: 'Guests', continue: 'Continue', back: 'Back', confirm: 'Confirm booking',
    demo: 'Concept demo: no payment is taken. Please use sample details, not real personal information.',
    payAtHotel: 'Nothing to pay now · pay at the hotel', summary: 'Summary', nightly: 'Nightly rates', subtotal: 'Subtotal', taxes: 'Taxes (10%)', total: 'Total',
    soldOut: 'Someone just took the last spot for these dates. Pick another option.', error: 'Something went wrong. Please try again.',
    done: 'You’re booked!', ref: 'Booking reference', saved: 'Save this reference. You can view or cancel the booking under “My booking”.', manage: 'Manage booking', home: 'Back to Marea Bay',
    invalid: 'Please check your name and email.', missing: 'This booking link is incomplete. Start again from a room or experience.',
  },
  pay: {
    title: 'Payment', atHotel: 'Pay at the hotel', atHotelNote: 'Nothing to pay now. Settle up when you check out.',
    paypal: 'Pay now with PayPal (test sandbox)', paypalNote: 'Sandbox only: use a PayPal sandbox test account. No real money moves.',
    sandboxNote: 'Card payments use PayPal’s test sandbox once it’s connected.',
    demo: 'Concept demo: PayPal runs in test sandbox, so no real money is taken. Please use sample details, not real personal information.',
    loading: 'Loading PayPal…', failed: 'PayPal couldn’t load right now. You can still book and pay at the hotel.',
    error: 'PayPal didn’t finish the payment. Nothing was booked. Try again or choose pay at the hotel.',
    cancelled: 'PayPal window closed. Nothing was charged or booked.',
    paidSoldOut: 'Your sandbox payment went through, but someone took the last spot a moment earlier. A full refund would be issued to PayPal (sandbox: no real money moves).',
    paidError: 'Your sandbox payment went through, but the booking couldn’t be saved. A full refund would be issued to PayPal (sandbox: no real money moves).',
    paid: 'Paid with PayPal (sandbox)', order: 'PayPal order', payNow: 'Pay now with PayPal', retry: 'Try saving the booking again',
    refund: (amount: string) => `You paid with PayPal, so a refund of ${amount} would be issued to PayPal (sandbox: no real money moves).`,
    refunded: (amount: string) => `A refund of ${amount} would be issued to PayPal (sandbox: no real money moves).`,
  },
  manage: { title: 'My booking', sub: 'Enter your booking reference and the email you booked with.', ref: 'Booking reference', find: 'Find booking', notFound: 'We couldn’t find a booking with those details.', cancel: 'Cancel booking', cancelled: 'This booking is cancelled.', confirmCancel: 'Yes, cancel it', keep: 'Keep it', cancelNote: 'Free cancellation up to the day before arrival.' },
  tonight: { label: 'Tonight at Marea Bay', free: (n: number) => `${n} room${n === 1 ? '' : 's'} free tonight`, full: 'Fully booked tonight', book: 'Book tonight' },
  stats: [['20', 'rooms on one cove'], ['4', 'guided experiences'], ['2', 'languages, one booking'], ['0', 'double bookings, ever']],
  amen: {
    title: 'Everything on the cove', sub: 'Included with every stay, no resort fee.',
    items: [
      ['Reef-safe swim cove', 'Calm, clear water a few steps from every room, with free snorkel gear.'],
      ['Farm-to-table kitchen', 'Breakfast from the hotel garden and fish landed in the bay that morning.'],
      ['River-stone spa', 'Two open-air treatment rooms beside the Rio Grande.'],
      ['Fast, quiet Wi-Fi', 'Fibre everywhere, and phone-free hours at the pool if you want them.'],
      ['Sunset rooftop', 'Rum tastings and live mento music on Friday and Saturday nights.'],
      ['Airport pickup', 'Shared transfers from Kingston, booked with your stay.'],
    ],
  },
  where: {
    title: 'Find the cove', sub: 'On the north-east coast of Jamaica, where the Blue Mountains drop into the sea.',
    pins: [['Marea Bay', 'You are here'], ['Rio Grande', '10 min'], ['Blue Lagoon', '15 min'], ['Port Antonio', '20 min']],
    sea: 'Caribbean Sea', hills: 'Blue Mountains',
    note: 'Marea Bay is a fictional hotel. The places nearby are real; travel times are estimates.',
  },
  faq: {
    title: 'Good to know',
    items: [
      ['When are check-in and check-out?', 'Check-in is from 3 PM and check-out is by 11 AM. Ask at booking if you need an early room.'],
      ['Can I cancel?', 'Yes. Cancellation is free up to the day before arrival, under “My booking”.'],
      ['How is the price worked out?', 'Nightly rates rise 25% from mid-December to mid-April and 15% on Friday and Saturday nights. Taxes of 10% are included in every total.'],
      ['Are children welcome?', 'Yes. The two-bedroom villa sleeps five and cots are free in every room.'],
      ['Is this a real hotel?', 'No. Marea Bay is a concept site with sample data. Bookings are real database records, but nothing is charged.'],
    ],
  },
  upsell: { title: 'Make a day of it', sub: 'Guided trips with live seat counts, from the day you arrive.', see: 'See departures' },
  footer: { concept: 'Marea Bay is a fictional hotel. A concept booking site designed and built by Taje Thomas.', built: 'Next.js · PostgreSQL (Neon) · Vercel' },
  langName: 'English',
}

const es: typeof en = {
  brand: 'Marea Bay',
  nav: { stay: 'Hospedaje', experiences: 'Experiencias', hotel: 'El hotel', manage: 'Mi reserva', book: 'Reservar' },
  hero: {
    eyebrow: 'Hotel boutique · Portland, Jamaica',
    title: 'Donde el río se encuentra con el arrecife.',
    sub: 'Veinte habitaciones en una cala tranquila, disponibilidad en tiempo real y aventuras que empiezan en tu puerta.',
  },
  search: { checkIn: 'Llegada', checkOut: 'Salida', guests: 'Huéspedes', cta: 'Ver disponibilidad', nights: (n: number) => `${n} noche${n === 1 ? '' : 's'}` },
  rooms: { title: 'Habitaciones y villas', sub: 'Cada habitación se reserva en tiempo real. Lo que ves es lo que está libre.', from: 'desde', night: 'noche', upTo: (n: number) => `Hasta ${n} ${n === 1 ? 'huésped' : 'huéspedes'}`, view: 'Ver y reservar', left: (n: number) => (n === 0 ? 'Agotado' : n <= 2 ? n === 1 ? 'Solo queda 1' : `Solo quedan ${n}` : `${n} disponibles`), size: 'm²' },
  tours: { title: 'Experiencias', sub: 'Grupos pequeños, guías locales, cupos en vivo.', perPerson: 'por persona', hours: (h: number) => `${h} horas`, seatsLeft: (n: number) => (n === 0 ? 'Completo' : n === 1 ? 'Queda 1 cupo' : `Quedan ${n} cupos`), pick: 'Elige una salida', level: 'Nivel' },
  results: { title: 'Tu estadía', change: 'Cambiar fechas', none: 'Ninguna habitación coincide con esas fechas y huéspedes. Prueba otras fechas.', total: 'Total', taxes: 'incl. 10% de impuestos', select: 'Elegir', tooMany: (n: number) => `Capacidad máxima ${n} ${n === 1 ? 'huésped' : 'huéspedes'}`, live: 'Disponibilidad en vivo · se actualiza cada 15 segundos' },
  calendar: { legend: { free: 'Disponible', low: 'Últimas habitaciones', full: 'Agotado' }, prev: 'Mes anterior', next: 'Mes siguiente', pickOut: 'Ahora elige tu fecha de salida', pickIn: 'Elige tu fecha de llegada' },
  book: {
    steps: ['Tu viaje', 'Datos del huésped', 'Revisión'], name: 'Nombre completo', email: 'Correo electrónico', guests: 'Huéspedes', continue: 'Continuar', back: 'Atrás', confirm: 'Confirmar reserva',
    demo: 'Demo conceptual: no se cobra nada. Usa datos de ejemplo, no información personal real.',
    payAtHotel: 'Nada que pagar ahora · paga en el hotel', summary: 'Resumen', nightly: 'Tarifas por noche', subtotal: 'Subtotal', taxes: 'Impuestos (10%)', total: 'Total',
    soldOut: 'Alguien acaba de tomar el último cupo para esas fechas. Elige otra opción.', error: 'Algo salió mal. Inténtalo de nuevo.',
    done: '¡Reserva confirmada!', ref: 'Código de reserva', saved: 'Guarda este código. Puedes ver o cancelar la reserva en “Mi reserva”.', manage: 'Gestionar reserva', home: 'Volver a Marea Bay',
    invalid: 'Revisa tu nombre y correo.', missing: 'Este enlace de reserva está incompleto. Empieza de nuevo desde una habitación o experiencia.',
  },
  pay: {
    title: 'Pago', atHotel: 'Pagar en el hotel', atHotelNote: 'Nada que pagar ahora. Pagas al hacer el check-out.',
    paypal: 'Pagar ahora con PayPal (sandbox de prueba)', paypalNote: 'Solo sandbox: usa una cuenta de prueba de PayPal sandbox. No se mueve dinero real.',
    sandboxNote: 'Los pagos con tarjeta usan el sandbox de prueba de PayPal cuando esté conectado.',
    demo: 'Demo conceptual: PayPal funciona en sandbox de prueba, así que no se cobra dinero real. Usa datos de ejemplo, no información personal real.',
    loading: 'Cargando PayPal…', failed: 'PayPal no pudo cargarse ahora. Igual puedes reservar y pagar en el hotel.',
    error: 'PayPal no completó el pago. No se hizo ninguna reserva. Inténtalo de nuevo o elige pagar en el hotel.',
    cancelled: 'Se cerró la ventana de PayPal. No se cobró ni se reservó nada.',
    paidSoldOut: 'Tu pago de prueba se realizó, pero alguien tomó el último cupo un momento antes. Se emitiría un reembolso completo a PayPal (sandbox: no se mueve dinero real).',
    paidError: 'Tu pago de prueba se realizó, pero no se pudo guardar la reserva. Se emitiría un reembolso completo a PayPal (sandbox: no se mueve dinero real).',
    paid: 'Pagado con PayPal (sandbox)', order: 'Orden de PayPal', payNow: 'Pagar ahora con PayPal', retry: 'Intentar guardar la reserva de nuevo',
    refund: (amount: string) => `Pagaste con PayPal, así que se emitiría un reembolso de ${amount} a PayPal (sandbox: no se mueve dinero real).`,
    refunded: (amount: string) => `Se emitiría un reembolso de ${amount} a PayPal (sandbox: no se mueve dinero real).`,
  },
  manage: { title: 'Mi reserva', sub: 'Ingresa tu código de reserva y el correo con el que reservaste.', ref: 'Código de reserva', find: 'Buscar reserva', notFound: 'No encontramos una reserva con esos datos.', cancel: 'Cancelar reserva', cancelled: 'Esta reserva está cancelada.', confirmCancel: 'Sí, cancelarla', keep: 'Mantenerla', cancelNote: 'Cancelación gratuita hasta el día anterior a la llegada.' },
  tonight: { label: 'Esta noche en Marea Bay', free: (n: number) => (n === 1 ? '1 habitación libre esta noche' : `${n} habitaciones libres esta noche`), full: 'Completo esta noche', book: 'Reservar esta noche' },
  stats: [['20', 'habitaciones en una cala'], ['4', 'experiencias guiadas'], ['2', 'idiomas, una reserva'], ['0', 'reservas dobles, nunca']],
  amen: {
    title: 'Todo en la cala', sub: 'Incluido en cada estadía, sin cargo de resort.',
    items: [
      ['Cala para nadar', 'Agua tranquila y clara a pocos pasos de cada habitación, con equipo de snorkel gratis.'],
      ['Cocina de la granja a la mesa', 'Desayuno del huerto del hotel y pescado de la bahía de esa misma mañana.'],
      ['Spa de piedra de río', 'Dos salas de tratamiento al aire libre junto al Río Grande.'],
      ['Wi-Fi rápido y tranquilo', 'Fibra en todas partes y horas sin teléfono en la piscina si las quieres.'],
      ['Azotea al atardecer', 'Catas de ron y música mento en vivo los viernes y sábados.'],
      ['Traslado del aeropuerto', 'Traslados compartidos desde Kingston, reservados con tu estadía.'],
    ],
  },
  where: {
    title: 'Encuentra la cala', sub: 'En la costa noreste de Jamaica, donde las Montañas Azules caen al mar.',
    pins: [['Marea Bay', 'Estás aquí'], ['Río Grande', '10 min'], ['Laguna Azul', '15 min'], ['Port Antonio', '20 min']],
    sea: 'Mar Caribe', hills: 'Montañas Azules',
    note: 'Marea Bay es un hotel ficticio. Los lugares cercanos son reales; los tiempos de viaje son aproximados.',
  },
  faq: {
    title: 'Conviene saber',
    items: [
      ['¿A qué hora es la llegada y la salida?', 'La llegada es desde las 3 PM y la salida antes de las 11 AM. Pregunta al reservar si necesitas la habitación antes.'],
      ['¿Puedo cancelar?', 'Sí. La cancelación es gratuita hasta el día anterior a la llegada, en “Mi reserva”.'],
      ['¿Cómo se calcula el precio?', 'Las tarifas suben un 25% de mediados de diciembre a mediados de abril y un 15% las noches de viernes y sábado. El 10% de impuestos está incluido en cada total.'],
      ['¿Se admiten niños?', 'Sí. La villa de dos habitaciones es para cinco personas y las cunas son gratis en todas las habitaciones.'],
      ['¿Es un hotel real?', 'No. Marea Bay es un sitio conceptual con datos de ejemplo. Las reservas son registros reales en la base de datos, pero no se cobra nada.'],
    ],
  },
  upsell: { title: 'Aprovecha el día', sub: 'Excursiones guiadas con cupos en vivo, desde el día que llegas.', see: 'Ver salidas' },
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
