import { Link } from '@tanstack/react-router'
import { useState } from 'react'

import type { ModelResult, Spread } from '@/lib/data'
import { findModel } from '@/lib/models'
import { cn, percent } from '@/lib/utils'

type ComponentProps = { models: ModelResult[] }
type Test = 'time' | 'shuffled' | 'newBearing'

const TESTS: { id: Test; name: string; mark: string; note: string }[] = [
  {
    id: 'shuffled',
    name: 'Shuffled windows',
    mark: 'border-2 border-chalk bg-ground',
    note: 'Half-overlapping windows, shuffled. Nearly every test window shares samples with a training window.',
  },
  {
    id: 'time',
    name: 'Later in time',
    mark: 'bg-thread',
    note: 'The first 70 % of each recording trains, the last 30 % tests. No sample is shared.',
  },
  {
    id: 'newBearing',
    name: 'New bearing',
    mark: 'rotate-45 bg-chalk',
    note: 'All recordings of one fault size stay out of training. The bar spans the three sizes held out.',
  },
]
const TICKS = [0, 25, 50, 75, 100]

export function SplitChart({ models }: ComponentProps) {
  const [order, setOrder] = useState<Test>('time')
  const sorted = models.toSorted((a, b) => b[order].mean - a[order].mean)
  return (
    <section className="mt-16 sm:mt-24" aria-labelledby="tests">
      <h2 id="tests" className="text-5xl sm:text-7xl">
        Three tests
      </h2>
      <dl className="mt-6 grid gap-x-12 gap-y-5 md:grid-cols-3">
        {TESTS.map((test) => (
          <div key={test.id}>
            <dt className="flex items-center gap-3 text-lg font-semibold">
              <span
                aria-hidden
                className={cn(
                  'size-3.5 shrink-0',
                  test.mark,
                  test.id !== 'newBearing' && 'rounded-full',
                )}
              />
              {test.name}
            </dt>
            <dd className="mt-1 text-quiet">{test.note}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-10 max-w-[68ch] text-lg/7">
        The order does not last. The spectrogram CNN is right every time later in time, and
        60&nbsp;% of the time on a new bearing. The best score there, 69&nbsp;%, comes from filters
        that were never trained, with an SVM behind them. Shuffling changes little. The three
        held-out sizes differ a lot, so a small gap between two models means little.
      </p>
      <fieldset className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2">
        <legend className="float-left mr-6 text-quiet">Order by</legend>
        {TESTS.map((test) => (
          <label key={test.id} className="flex min-h-11 cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="order"
              className="size-4 accent-chalk"
              checked={order === test.id}
              onChange={() => setOrder(test.id)}
            />
            {test.name}
          </label>
        ))}
      </fieldset>
      <table className="mt-4 w-full border-collapse">
        <caption className="sr-only">
          Mean accuracy in percent of nineteen models in three tests
        </caption>
        <thead>
          <tr className="text-left text-xs text-quiet sm:text-[0.9375rem]">
            <th className="w-[8.5rem] pb-2 font-normal sm:w-48">Model</th>
            <th aria-hidden className="relative pb-2 font-normal">
              <Scale />
            </th>
            {TESTS.map((test) => (
              <th
                key={test.id}
                className={cn(
                  'w-24 pb-2 pl-3 text-right font-normal max-lg:sr-only',
                  order === test.id && 'text-thread',
                )}
              >
                {test.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((model) => (
            <tr key={model.id} className="border-t border-line hover:bg-raised">
              <th className="py-0 text-left text-xs font-normal sm:text-base">
                <Link
                  to="/models/$id"
                  params={{ id: model.id }}
                  className="block py-2.5 hover:underline"
                >
                  {findModel(model.id)?.short}
                </Link>
              </th>
              <td className="relative">
                <Marks model={model} />
              </td>
              {TESTS.map((test) => (
                <td
                  key={test.id}
                  className={cn(
                    'pl-3 text-right text-quiet max-lg:sr-only',
                    order === test.id && 'text-thread',
                  )}
                >
                  {percent(model[test.id].mean)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

function Scale() {
  return (
    <span className="relative mx-2 block h-5">
      {TICKS.map((tick) => (
        <span key={tick} className="absolute -translate-x-1/2" style={{ left: `${tick}%` }}>
          {tick}
        </span>
      ))}
    </span>
  )
}

function Marks({ model }: { model: ModelResult }) {
  return (
    <div aria-hidden className="absolute inset-x-2 inset-y-0">
      {TICKS.map((tick) => (
        <span key={tick} className="absolute inset-y-0 w-px bg-line" style={{ left: `${tick}%` }} />
      ))}
      <Range spread={model.newBearing} />
      {TESTS.map((test) => (
        <span
          key={test.id}
          className={cn(
            'absolute top-1/2 -mt-1.5 -ml-1.5 size-3 transition-[left] duration-300',
            test.mark,
            test.id !== 'newBearing' && 'rounded-full',
            test.id === 'shuffled' && '-mt-2 -ml-2 size-4',
          )}
          style={{ left: `${model[test.id].mean}%` }}
        />
      ))}
    </div>
  )
}

function Range({ spread }: { spread: Spread }) {
  return (
    <span
      className="absolute top-1/2 -mt-px h-0.5 bg-chalk/50"
      style={{ left: `${spread.min}%`, width: `${spread.max - spread.min}%` }}
    />
  )
}
