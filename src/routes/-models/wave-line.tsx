type ComponentProps = { samples: number[]; color: string }

const WIDTH = 1023
const HALF = 60
const LIMIT = 4 // g

export function WaveLine({ samples, color }: ComponentProps) {
  const points = samples.map((value, i) => `${i},${(HALF - (value / LIMIT) * HALF).toFixed(1)}`)
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HALF * 2}`}
      preserveAspectRatio="none"
      className="block h-20 w-full overflow-visible sm:h-24"
      aria-hidden
    >
      <path
        d={`M0,${HALF}H${WIDTH}`}
        stroke="var(--color-line)"
        vectorEffect="non-scaling-stroke"
      />
      <polyline
        points={points.join(' ')}
        fill="none"
        stroke={color}
        strokeWidth="1.25"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
