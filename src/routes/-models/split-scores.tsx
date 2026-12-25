import { Link } from '@tanstack/react-router'

import type { ModelResult } from '@/lib/data'
import { sizeName } from '@/lib/dye'
import { percent } from '@/lib/utils'

type ComponentProps = { result: ModelResult }

export function SplitScores({ result }: ComponentProps) {
  const { time, shuffled, newBearing } = result
  return (
    <section className="mt-24 grid gap-x-12 gap-y-6 lg:grid-cols-[17rem_1fr]">
      <div>
        <h2 className="text-5xl">How it scores</h2>
        <p className="mt-3 text-base/6 text-quiet">
          The test decides the score.{' '}
          <Link to="/results" className="prose-link">
            Compare all nineteen
          </Link>
          .
        </p>
      </div>
      <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-3">
        <Score value={time.mean} label="Later in time">
          12 conditions. Runs from {percent(time.min)} to {percent(time.max)}.
        </Score>
        <Score value={shuffled.mean} label="Shuffled windows">
          12 conditions, the split of the 2024 notebooks. Runs from {percent(shuffled.min)} to{' '}
          {percent(shuffled.max)}.
        </Score>
        <Score value={newBearing.mean} label="New bearing">
          4 fault kinds.{' '}
          {newBearing.sizes
            .map(({ size, accuracy }) => `${percent(accuracy)} with ${sizeName(size)} held out`)
            .join(', ')}
          .
        </Score>
      </dl>
    </section>
  )
}

type ScoreProps = React.PropsWithChildren<{ value: number; label: string }>

function Score({ value, label, children }: ScoreProps) {
  return (
    <div className="flex flex-col border-t-2 border-thread pt-3">
      <dt className="text-lg">{label}</dt>
      <dd>
        <p className="mt-2 font-tall text-7xl leading-none">
          {percent(value)}
          <span className="ml-1 text-4xl">%</span>
        </p>
        <p className="mt-3 text-quiet">{children}</p>
      </dd>
    </div>
  )
}
