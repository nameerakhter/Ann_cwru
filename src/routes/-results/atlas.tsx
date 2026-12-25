import { useState } from 'react'

import type { Results } from '@/lib/data'
import { conditionName, dyeOf } from '@/lib/dye'
import { findModel } from '@/lib/models'
import { levelName } from '@/lib/utils'

type ComponentProps = { results: Results }

const LOADS = [0, 1, 2, 3]

/** 48 recordings. Every cell has one bar per model, always in the order of the cloth. */
export function Atlas({ results }: ComponentProps) {
  const [level, setLevel] = useState(0)
  const [shown, setShown] = useState(4)
  const cell = Math.floor(shown / 4)
  const scores = results.models.map((model) => ({ id: model.id, score: model.cells[level][shown] }))
  const right = scores.filter(({ score }) => score >= 90).length
  return (
    <section className="mt-28 sm:mt-40" aria-labelledby="atlas">
      <div className="grid gap-x-12 gap-y-4 lg:grid-cols-[auto_minmax(0,38rem)] lg:items-end lg:justify-between">
        <h2 id="atlas" className="text-5xl sm:text-7xl">
          Forty-eight recordings
        </h2>
        <p className="text-lg/7 text-quiet">
          Fault and size across, motor load down. Each cell holds nineteen bars, one per model, in
          the order of the cloth. A full bar means every test window was right. Choose a cell to
          read it.
        </p>
      </div>
      <label className="mt-8 block max-w-sm">
        <span className="flex justify-between">
          Noise <output className="text-quiet">{levelName(results.levels[level])}</output>
        </span>
        <input
          type="range"
          className="shuttle"
          min={0}
          max={results.levels.length - 1}
          value={level}
          aria-valuetext={levelName(results.levels[level])}
          onChange={(event) => setLevel(event.target.valueAsNumber)}
        />
      </label>
      <div className="mt-6 grid gap-10 xl:grid-cols-[1fr_17rem]">
        <ul className="grid grid-cols-[auto_repeat(4,1fr)] gap-1 lg:grid-flow-col lg:grid-cols-[auto_repeat(12,minmax(0,1fr))] lg:grid-rows-[auto_repeat(4,5.5rem)]">
          <li aria-hidden />
          {LOADS.map((load) => (
            <li
              key={load}
              className="text-sm text-quiet max-lg:text-center lg:flex lg:items-center lg:pr-2 lg:text-base"
            >
              {load}&nbsp;hp
            </li>
          ))}
          {results.conditions.map((condition, c) => (
            <li key={condition.id} className="contents">
              <p className="self-center pr-2 text-xs leading-tight lg:h-10 lg:self-end">
                {conditionName(condition)}
              </p>
              {LOADS.map((load) => {
                const index = c * 4 + load
                return (
                  <button
                    key={load}
                    type="button"
                    aria-pressed={shown === index}
                    aria-label={`${conditionName(condition)} at ${load} hp`}
                    onClick={() => setShown(index)}
                    className="flex h-14 cursor-pointer items-end gap-px bg-raised p-1 outline-thread hover:outline-1 aria-pressed:outline-2 lg:h-full"
                  >
                    {results.models.map((model) => (
                      <span
                        key={model.id}
                        className="h-full flex-1 origin-bottom transition-transform duration-300"
                        style={{
                          background: dyeOf(condition),
                          transform: `scaleY(${Math.max(model.cells[level][index] / 100, 0.02)})`,
                        }}
                      />
                    ))}
                  </button>
                )
              })}
            </li>
          ))}
        </ul>
        <div aria-live="polite">
          <h3 className="text-3xl">
            {conditionName(results.conditions[cell])} at {shown % 4} hp
          </h3>
          <p className="mt-1 text-quiet">
            {right} of 19 models name at least 90 % of its windows. CWRU file{' '}
            {results.conditions[cell].files[shown % 4]}.
          </p>
          <ul className="mt-3 columns-2 gap-6 xl:columns-1">
            {scores.map(({ id, score }) => (
              <li key={id} className="flex justify-between text-[0.9375rem]/6">
                {findModel(id)?.short} <span>{score}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
