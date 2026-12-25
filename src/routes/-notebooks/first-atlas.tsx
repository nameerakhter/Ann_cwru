import type { Condition, Notebooks } from '@/lib/data'
import { conditionName, dyeOf } from '@/lib/dye'

type ComponentProps = { atlas: Notebooks['atlas']; conditions: Condition[] }

const MODELS = [
  { id: 'dense', name: 'Dense network' },
  { id: 'cnn', name: '1D CNN' },
  { id: 'image', name: '32 × 32 image CNN' },
] as const
const LOADS = [0, 1, 2, 3]

/** The printed per-recording accuracy of the 47-class notebook. */
export function FirstAtlas({ atlas, conditions }: ComponentProps) {
  return (
    <section className="mt-28 sm:mt-40" aria-labelledby="first">
      <div className="grid gap-x-12 gap-y-4 lg:grid-cols-[auto_minmax(0,38rem)] lg:items-end lg:justify-between">
        <h2 id="first" className="text-5xl sm:text-7xl">
          The first notebook, up close
        </h2>
        <p className="text-lg/7 text-quiet">
          The first notebook asked for the exact recording, load included. It printed a score for
          each of 47 recordings. The normal bearing at 2 hp is not among them.
        </p>
      </div>
      <div className="mt-10 grid gap-x-10 gap-y-14 lg:grid-cols-3">
        {MODELS.map((model) => (
          <table key={model.id} className="w-full table-fixed border-separate border-spacing-0.5">
            <caption className="mb-3 text-left text-2xl">{model.name}</caption>
            <thead>
              <tr className="text-sm text-quiet">
                <th className="w-28 text-left font-normal">Recording</th>
                {LOADS.map((load) => (
                  <th key={load} className="font-normal">
                    {load} hp
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {conditions.map((condition, c) => (
                <tr key={condition.id}>
                  <th className="text-left text-sm font-normal whitespace-nowrap">
                    {conditionName(condition)}
                  </th>
                  {LOADS.map((load) => (
                    <Cell key={load} score={atlas[model.id][c * 4 + load]} dye={dyeOf(condition)} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </div>
    </section>
  )
}

function Cell({ score, dye }: { score: number | null; dye: string }) {
  if (score === null) return <td className="h-9 text-center text-sm text-quiet">none</td>
  return (
    <td className="relative h-9 bg-raised p-0 text-center text-sm">
      <span
        aria-hidden
        className="absolute bottom-0 left-0 h-1"
        style={{ width: `${score}%`, background: dye }}
      />
      {Math.round(score)}
    </td>
  )
}
