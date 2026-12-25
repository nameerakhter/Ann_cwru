import { Link } from '@tanstack/react-router'

import type { Results } from '@/lib/data'
import { findModel } from '@/lib/models'
import { levelName } from '@/lib/utils'

type ComponentProps = { results: Results }

/** Fill height shows the score, so the table reads as nineteen falling profiles. */
export function NoiseTable({ results }: ComponentProps) {
  const zeroDb = results.levels.indexOf(0)
  const sorted = results.models.toSorted((a, b) => b.noise[zeroDb] - a.noise[zeroDb])
  return (
    <section className="mt-28 sm:mt-40" aria-labelledby="noise">
      <div className="grid gap-x-12 gap-y-4 lg:grid-cols-[auto_minmax(0,38rem)] lg:items-end lg:justify-between">
        <h2 id="noise" className="text-5xl sm:text-7xl">
          Who holds on in noise
        </h2>
        <p className="text-lg/7 text-quiet">
          Percent right, later in time, for each noise level in dB. No model saw noise in training.
          At 0&nbsp;dB the noise is as strong as the signal. There the multiscale CNN keeps
          82&nbsp;% and the dense network 79&nbsp;%. No other model passes 60&nbsp;%. A blind guess
          is right about 8&nbsp;% of the time. The order follows the 0&nbsp;dB column.
        </p>
      </div>
      <table className="mt-8 w-full table-fixed border-separate border-spacing-x-px border-spacing-y-0 sm:border-spacing-x-0.5">
        <thead>
          <tr className="text-xs text-quiet sm:text-[0.9375rem]">
            <th className="w-[6.5rem] pb-2 text-left font-normal sm:w-48">Model</th>
            {results.levels.map((level) => (
              <th key={level} className="pb-2 font-normal">
                {level === null ? 'None' : levelName(level).replace(' dB', '')}
                <span className="max-sm:sr-only">{level === null ? '' : ' dB'}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((model) => (
            <tr key={model.id}>
              <th className="border-t border-line text-left text-xs font-normal sm:text-base">
                <Link
                  to="/models/$id"
                  params={{ id: model.id }}
                  className="block py-3 hover:underline"
                >
                  {findModel(model.id)?.short}
                </Link>
              </th>
              {model.noise.map((score, level) => (
                <td
                  key={results.levels[level]}
                  className="relative border-t border-line p-0 text-center text-xs sm:text-base"
                >
                  <span
                    aria-hidden
                    className="absolute inset-x-0 bottom-0 bg-[#2b5a4a]"
                    style={{ height: `${score}%` }}
                  />
                  <span className="relative">{Math.round(score)}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
