import type { Locale } from '@/lib/catalog'
import { t } from '@/lib/i18n'
import Reveal from './Reveal'

const icons = [
  // swim cove: waves
  <path
    key="0"
    d="M3 15c2 0 2-1.5 4-1.5S9 15 11 15s2-1.5 4-1.5 2 1.5 4 1.5M3 19c2 0 2-1.5 4-1.5S9 19 11 19s2-1.5 4-1.5 2 1.5 4 1.5M12 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z"
  />,
  // kitchen: leaf
  <path key="1" d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15M5 19l7-7" />,
  // spa: drop + stones
  <path key="2" d="M12 3s5 5.5 5 9a5 5 0 0 1-10 0c0-3.5 5-9 5-9ZM4 21h16" />,
  // wifi
  <path key="3" d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01" />,
  // rooftop: sun on horizon
  <path key="4" d="M3 17h18M6 17a6 6 0 0 1 12 0M12 5v2M5 9l1.5 1.5M19 9l-1.5 1.5M3 21h18" />,
  // airport: plane
  <path key="5" d="M10 14 3 12l1-2 7 1 4-6h2l-2 7 5 1 1-2h2l-1 4 1 4h-2l-1-2-5 1 2 7h-2l-4-6Z" />,
]

export function Stats({ locale }: { locale: Locale }) {
  const d = t(locale)
  return (
    <section className="mx-auto max-w-6xl px-5 pt-16">
      <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
        {d.stats.map(([n, l], i) => (
          <Reveal key={l} delay={i * 0.06}>
            <p className="font-serif text-5xl text-lagoon sm:text-6xl">{n}</p>
            <p className="mt-1 text-sm text-ink/70">{l}</p>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

export function Amenities({ locale }: { locale: Locale }) {
  const d = t(locale)
  return (
    <section id="hotel" className="cv-auto mt-24 scroll-mt-20 bg-sand py-20">
      <div className="mx-auto max-w-6xl px-5">
        <Reveal>
          <h2 className="font-serif text-4xl sm:text-5xl">{d.amen.title}</h2>
          <p className="mt-3 max-w-xl text-ink/70">{d.amen.sub}</p>
        </Reveal>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {d.amen.items.map(([title, body], i) => (
            <Reveal key={title} delay={i * 0.05}>
              <div className="group h-full rounded-3xl bg-shell p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-lagoon/10 text-lagoon transition group-hover:bg-lagoon group-hover:text-white">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-6 w-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    {icons[i]}
                  </svg>
                </span>
                <h3 className="mt-4 font-serif text-xl">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/70">{body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

// An illustrated map of the coast. Positions are drawn for looks, not to scale.
const pinPos = [
  [470, 210],
  [300, 250],
  [610, 175],
  [365, 120],
]

export function Where({ locale }: { locale: Locale }) {
  const d = t(locale)
  return (
    <section id="where" className="cv-auto mx-auto max-w-6xl scroll-mt-20 px-5 pt-24">
      <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.4fr]">
        <Reveal>
          <h2 className="font-serif text-4xl sm:text-5xl">{d.where.title}</h2>
          <p className="mt-3 text-ink/70">{d.where.sub}</p>
          <ul className="mt-6 divide-y divide-ink/10">
            {d.where.pins.map(([name, time], i) => (
              <li key={name} className="flex items-center justify-between py-3">
                <span className="flex items-center gap-3">
                  <span
                    className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold text-white ${i === 0 ? 'bg-coral-deep' : 'bg-lagoon'}`}
                  >
                    {i === 0 ? '★' : i}
                  </span>
                  {name}
                </span>
                <span className="text-sm text-ink/70">{time}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-ink/70">{d.where.note}</p>
        </Reveal>
        <Reveal delay={0.1}>
          <svg
            viewBox="0 0 800 420"
            className="card-shadow w-full rounded-3xl bg-[#cfeee9]"
            role="img"
            aria-label={d.where.title}
          >
            <defs>
              <linearGradient id="land" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#3f7d5c" />
                <stop offset="1" stopColor="#a3c98a" />
              </linearGradient>
              <pattern id="ripple" width="40" height="16" patternUnits="userSpaceOnUse">
                <path d="M0 8q10-6 20 0t20 0" fill="none" stroke="#9bd8cf" strokeWidth="1.5" />
              </pattern>
            </defs>
            <rect width="800" height="420" fill="url(#ripple)" opacity=".6" />
            <path
              d="M0 0h800v150c-40 10-80 40-130 30s-70 20-110 40-70-15-95 5-30 45-60 40-50-30-80-20-60 40-110 35-80-30-120-20-60 30-95 25V0Z"
              fill="url(#land)"
            />
            <path
              d="M80 30l60-25 50 30 60-28 70 34 50-22 80 30 60-26 70 30"
              fill="none"
              stroke="#2c5a43"
              strokeWidth="3"
              strokeLinecap="round"
              opacity=".5"
            />
            <path d="M300 0c10 60-30 110 0 250" fill="none" stroke="#7cc4e8" strokeWidth="6" strokeLinecap="round" />
            <path
              className="wave"
              d="M-20 330q40-14 80 0t80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0"
              fill="none"
              stroke="#fff"
              strokeWidth="2"
              opacity=".7"
            />
            <path
              className="wave wave-1"
              d="M-20 370q40-14 80 0t80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0"
              fill="none"
              stroke="#fff"
              strokeWidth="2"
              opacity=".5"
            />
            <text
              x="40"
              y="395"
              fill="#0b3b3c"
              opacity=".55"
              fontSize="20"
              fontStyle="italic"
              fontFamily="Georgia, serif"
            >
              {d.where.sea}
            </text>
            <text
              x="770"
              y="44"
              textAnchor="end"
              fill="#eaf5ec"
              opacity=".9"
              fontSize="19"
              fontStyle="italic"
              fontFamily="Georgia, serif"
            >
              {d.where.hills}
            </text>
            {pinPos.map(([x, y], i) => (
              <g key={i} transform={`translate(${x} ${y})`}>
                {i === 0 && (
                  <circle
                    r="28"
                    fill="#f9735b"
                    opacity=".25"
                    className="sun-glow"
                    style={{ transformOrigin: 'center', transformBox: 'fill-box' }}
                  />
                )}
                <circle r={i === 0 ? 15 : 12} fill={i === 0 ? '#f9735b' : '#0f766e'} stroke="#fff" strokeWidth="3" />
                <text y="5" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">
                  {i === 0 ? '★' : i}
                </text>
                <text y={i === 3 ? -24 : 38} textAnchor="middle" fontSize="20" fontWeight="600" fill="#0b3b3c">
                  {d.where.pins[i][0]}
                </text>
              </g>
            ))}
          </svg>
        </Reveal>
      </div>
    </section>
  )
}

export function Faq({ locale }: { locale: Locale }) {
  const d = t(locale)
  return (
    <section id="faq" className="cv-auto mx-auto max-w-3xl scroll-mt-20 px-5 pt-24">
      <Reveal>
        <h2 className="text-center font-serif text-4xl sm:text-5xl">{d.faq.title}</h2>
      </Reveal>
      <div className="mt-8 grid gap-3">
        {d.faq.items.map(([q, a]) => (
          <details key={q} className="faq group rounded-2xl bg-white px-5 card-shadow">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold">
              {q}
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-sand text-lg transition group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="pb-5 text-ink/70">{a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
