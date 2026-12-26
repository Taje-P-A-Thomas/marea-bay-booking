// Illustrated seascape drawn in SVG: sky, sun, animated waves and palms.
// Each room and tour passes its own colours, so every listing has its own picture.
type SceneProps = {
  sky: [string, string]
  sea: string
  sun: string
  palms: number
  id: string
  className?: string
  label?: string
}

function Palm({ x, s, flip }: { x: number; s: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} 300) scale(${flip ? -s : s} ${s})`} fill="#0b2a2a" opacity="0.92">
      <path d="M0 0 C 6 -60, 14 -120, 30 -170 L 36 -168 C 22 -120, 14 -60, 8 0 Z" />
      <path d="M33 -170 c -30 -18 -62 -12 -84 8 c 26 -10 52 -10 80 -2 Z" />
      <path d="M33 -170 c 22 -26 56 -32 84 -20 c -28 -2 -56 6 -80 24 Z" />
      <path d="M33 -170 c -10 -30 -36 -48 -66 -48 c 26 8 46 24 60 50 Z" />
      <path d="M33 -170 c 14 -28 40 -40 70 -36 c -26 6 -48 18 -64 40 Z" />
      <path d="M33 -170 c -2 22 -18 44 -40 58 c 14 -18 26 -38 34 -60 Z" />
    </g>
  )
}

export default function Scene({ sky, sea, sun, palms, id, className, label }: SceneProps) {
  const positions = [40, 520, 120, 460, 250, 580, 330]
  return (
    <svg
      viewBox="0 0 640 360"
      className={className}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[1]} />
          <stop offset="1" stopColor={sky[0]} />
        </linearGradient>
        <linearGradient id={`sea-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sea} stopOpacity="0.85" />
          <stop offset="1" stopColor={sea} />
        </linearGradient>
        <radialGradient id={`sun-${id}`}>
          <stop offset="0" stopColor={sun} />
          <stop offset="0.6" stopColor={sun} stopOpacity="0.9" />
          <stop offset="1" stopColor={sun} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="640" height="360" fill={`url(#sky-${id})`} />
      <circle cx="400" cy="190" r="95" fill={`url(#sun-${id})`} className="sun-glow" />
      <circle cx="400" cy="190" r="46" fill={sun} />
      <path d="M0 210 C 120 190 220 205 320 198 C 440 190 540 205 640 196 L640 360 L0 360 Z" fill={`url(#sea-${id})`} />
      <g className="waves">
        {[0, 1, 2].map((i) => (
          <path
            key={i}
            className={`wave wave-${i}`}
            d={`M-40 ${236 + i * 30} q 40 -10 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0`}
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.35 - i * 0.08}
            strokeWidth={2.5}
          />
        ))}
      </g>
      <path
        d="M0 300 C 160 280 300 296 420 290 C 520 286 580 296 640 292 L640 360 L0 360 Z"
        fill="#f5e6c8"
        opacity="0.9"
      />
      {positions.slice(0, palms).map((x, i) => (
        <Palm key={i} x={x} s={0.6 + ((i * 37) % 30) / 60} flip={i % 2 === 1} />
      ))}
    </svg>
  )
}
