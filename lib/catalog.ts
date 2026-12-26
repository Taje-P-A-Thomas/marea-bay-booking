// Rooms and tours. Marea Bay is a fictional hotel; every detail is sample data.
export type Locale = 'en' | 'es'
export type L = Record<Locale, string>

export type Room = {
  slug: string
  name: L
  blurb: L
  guests: number
  units: number
  price: number // USD per night, before season and weekend adjustments
  size: number
  beds: L
  amenities: L[]
  scene: { sky: [string, string]; sea: string; sun: string; palms: number }
}

export type Tour = {
  slug: string
  name: L
  blurb: L
  hours: number
  price: number // USD per person
  seats: number // per departure
  times: string[]
  days: number[] // 0 = Sunday
  level: L
  scene: { sky: [string, string]; sea: string; sun: string; palms: number }
}

export const rooms: Room[] = [
  {
    slug: 'garden-casita',
    name: { en: 'Garden Casita', es: 'Casita del Jardín' },
    blurb: {
      en: 'A cottage wrapped in ginger lilies, with an outdoor rain shower and a hammock porch.',
      es: 'Una cabaña rodeada de lirios de jengibre, con ducha de lluvia al aire libre y porche con hamaca.',
    },
    guests: 2,
    units: 6,
    price: 189,
    size: 32,
    beds: { en: '1 queen bed', es: '1 cama queen' },
    amenities: [
      { en: 'Outdoor shower', es: 'Ducha exterior' },
      { en: 'Hammock porch', es: 'Porche con hamaca' },
      { en: 'Garden view', es: 'Vista al jardín' },
    ],
    scene: { sky: ['#fde68a', '#f9a8d4'], sea: '#0f766e', sun: '#fb923c', palms: 4 },
  },
  {
    slug: 'ocean-king',
    name: { en: 'Ocean View King', es: 'King con Vista al Mar' },
    blurb: {
      en: 'Floor-to-ceiling shutters open onto the bay. Wake to the sound of the reef.',
      es: 'Persianas de piso a techo que se abren a la bahía. Despierta con el sonido del arrecife.',
    },
    guests: 2,
    units: 8,
    price: 259,
    size: 38,
    beds: { en: '1 king bed', es: '1 cama king' },
    amenities: [
      { en: 'Private balcony', es: 'Balcón privado' },
      { en: 'Ocean view', es: 'Vista al mar' },
      { en: 'Espresso bar', es: 'Barra de espresso' },
    ],
    scene: { sky: ['#bae6fd', '#c4b5fd'], sea: '#0369a1', sun: '#fde047', palms: 2 },
  },
  {
    slug: 'cliffside-suite',
    name: { en: 'Cliffside Suite', es: 'Suite del Acantilado' },
    blurb: {
      en: 'A suite cut into the cliff with a plunge pool that seems to pour into the sea.',
      es: 'Una suite excavada en el acantilado con piscina privada que parece verterse en el mar.',
    },
    guests: 3,
    units: 4,
    price: 349,
    size: 56,
    beds: { en: '1 king bed + daybed', es: '1 cama king + diván' },
    amenities: [
      { en: 'Plunge pool', es: 'Piscina privada' },
      { en: 'Sunset terrace', es: 'Terraza al atardecer' },
      { en: 'Butler on call', es: 'Mayordomo a pedido' },
    ],
    scene: { sky: ['#fdba74', '#be185d'], sea: '#1e3a8a', sun: '#fef08a', palms: 1 },
  },
  {
    slug: 'two-bedroom-villa',
    name: { en: 'Two-Bedroom Villa', es: 'Villa de Dos Habitaciones' },
    blurb: {
      en: 'Room for the whole crew: a kitchen, a shaded deck and steps down to a quiet cove.',
      es: 'Espacio para todo el grupo: cocina, terraza con sombra y escalones a una cala tranquila.',
    },
    guests: 5,
    units: 2,
    price: 529,
    size: 110,
    beds: { en: '1 king, 2 twins, 1 sofa bed', es: '1 king, 2 individuales, 1 sofá cama' },
    amenities: [
      { en: 'Full kitchen', es: 'Cocina completa' },
      { en: 'Private cove access', es: 'Acceso a cala privada' },
      { en: 'Outdoor dining', es: 'Comedor exterior' },
    ],
    scene: { sky: ['#a7f3d0', '#93c5fd'], sea: '#155e75', sun: '#fcd34d', palms: 5 },
  },
]

export const tours: Tour[] = [
  {
    slug: 'lagoon-sunrise-kayak',
    name: { en: 'Lagoon sunrise kayak', es: 'Kayak al amanecer en la laguna' },
    blurb: {
      en: 'Paddle a glassy lagoon as the sun comes up, then swim where cold springs meet the sea.',
      es: 'Rema en una laguna cristalina al amanecer y nada donde los manantiales fríos se unen al mar.',
    },
    hours: 3,
    price: 75,
    seats: 10,
    times: ['06:30', '09:00'],
    days: [0, 1, 2, 3, 4, 5, 6],
    level: { en: 'Easy', es: 'Fácil' },
    scene: { sky: ['#fecaca', '#fde68a'], sea: '#0e7490', sun: '#f97316', palms: 3 },
  },
  {
    slug: 'river-rafting',
    name: { en: 'Bamboo river rafting', es: 'Balsa de bambú por el río' },
    blurb: {
      en: 'Drift two hours downriver on a hand-built bamboo raft, with a riverside lunch stop.',
      es: 'Navega dos horas río abajo en una balsa de bambú hecha a mano, con almuerzo junto al río.',
    },
    hours: 4,
    price: 95,
    seats: 12,
    times: ['09:00', '13:00'],
    days: [1, 2, 3, 4, 5, 6],
    level: { en: 'Easy', es: 'Fácil' },
    scene: { sky: ['#d9f99d', '#86efac'], sea: '#166534', sun: '#facc15', palms: 6 },
  },
  {
    slug: 'waterfall-hike',
    name: { en: 'Hidden waterfall hike', es: 'Caminata a la cascada escondida' },
    blurb: {
      en: 'A guided climb through rainforest to a three-tier waterfall with natural pools.',
      es: 'Un ascenso guiado por la selva hasta una cascada de tres niveles con pozas naturales.',
    },
    hours: 5,
    price: 65,
    seats: 14,
    times: ['08:00'],
    days: [0, 2, 4, 6],
    level: { en: 'Moderate', es: 'Moderado' },
    scene: { sky: ['#bbf7d0', '#67e8f9'], sea: '#047857', sun: '#fef9c3', palms: 7 },
  },
  {
    slug: 'glowing-bay-snorkel',
    name: { en: 'Glowing bay night snorkel', es: 'Snorkel nocturno en la bahía luminosa' },
    blurb: {
      en: 'Snorkel after dark as every stroke lights up with bioluminescent plankton.',
      es: 'Haz snorkel de noche mientras cada brazada se ilumina con plancton bioluminiscente.',
    },
    hours: 2.5,
    price: 85,
    seats: 8,
    times: ['19:00'],
    days: [1, 3, 5, 6],
    level: { en: 'Easy, swimmers only', es: 'Fácil, solo nadadores' },
    scene: { sky: ['#1e1b4b', '#312e81'], sea: '#0f172a', sun: '#e0e7ff', palms: 2 },
  },
]

export const roomBySlug = (s: string) => rooms.find((r) => r.slug === s)
export const tourBySlug = (s: string) => tours.find((t) => t.slug === s)
