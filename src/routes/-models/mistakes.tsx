import type { Condition, ModelResult } from '@/lib/data'
import { conditionName, dyeOf } from '@/lib/dye'

type ComponentProps = { result: ModelResult; conditions: Condition[] }

const SHOWN = 5

export function Mistakes({ result, conditions }: ComponentProps) {
  const mistakes = result.confusion
    .flatMap((row, truth) => row.map((share, answer) => ({ truth, answer, share })))
    .filter(({ truth, answer, share }) => truth !== answer && share > 0)
    .sort((a, b) => b.share - a.share)
    .slice(0, SHOWN)
  return (
    <section className="mt-24 grid gap-x-12 gap-y-6 lg:grid-cols-[17rem_1fr]">
      <div>
        <h2 className="text-5xl">What it mixes up</h2>
        <p className="mt-3 text-base/6 text-quiet">
          Without added noise, later in the same recordings. Share of the windows of each true
          condition.
        </p>
      </div>
      {mistakes.length === 0 ? (
        <p className="text-lg">Nothing. All three runs named every test window correctly.</p>
      ) : (
        <ol>
          {mistakes.map(({ truth, answer, share }) => (
            <li
              key={`${truth}-${answer}`}
              className="grid grid-cols-[1fr_4rem] items-center gap-x-4 border-t border-line py-3 text-lg sm:grid-cols-[23rem_1fr_4rem]"
            >
              <span>
                <Name condition={conditions[truth]} />
                <span className="text-quiet"> read as </span>
                <Name condition={conditions[answer]} />
              </span>
              <span
                aria-hidden
                className="h-3 max-sm:order-last max-sm:col-span-2 max-sm:mt-2"
                style={{
                  width: `${share}%`,
                  background: `repeating-linear-gradient(90deg, ${dyeOf(conditions[answer])} 0 6px, ${dyeOf(conditions[truth])} 6px 8px)`,
                }}
              />
              <span className="text-right">{share.toFixed(1)}&nbsp;%</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

function Name({ condition }: { condition: Condition }) {
  return <span className="whitespace-nowrap">{conditionName(condition)}</span>
}
