import { Link } from '@tanstack/react-router'

import { openingAt } from '@/components/cloth/opening'
import { answerAt, type ClothData, type Condition } from '@/lib/data'
import { conditionName, dyeOf } from '@/lib/dye'
import { findModel } from '@/lib/models'

import type { LoomLayout } from './layout'

type ComponentProps = {
  layout: LoomLayout
  cloth: ClothData
  conditions: Condition[]
  keep: number[]
  thread: number
  /** It stays in the page while closed, so that a scroll does not have to build it. */
  hidden: boolean
  level: number
  waveFailed: boolean
  onRetry: () => void
}

/** The 19 answers beside the pulled thread, each at the height of its row. */
export function ThreadAnswers(props: ComponentProps) {
  const { layout, cloth, conditions, keep, hidden, level, waveFailed, onRetry } = props
  const { center, width } = openingAt(layout.rect, keep.length, props.thread, layout.gap)
  const [, top, , height] = layout.rect
  const thread = cloth.threads[keep[props.thread]]
  const truth = conditions[thread.condition]
  const answers = cloth.answers.map((levels) => answerAt(levels[level], keep[props.thread]))
  const right = answers.filter((answer) => answer === thread.condition).length
  return (
    <div
      inert={hidden}
      className="absolute transition-[left,opacity] duration-500 ease-out inert:opacity-0 inert:duration-200"
      style={{ left: center - width / 2, width, top }}
      aria-live="polite"
    >
      <ul className="flex flex-col" style={{ height }}>
        {answers.map((answer, row) => {
          const isRight = answer === thread.condition
          return (
            <li
              key={cloth.models[row]}
              className="grid min-h-0 flex-1 grid-cols-[31%_1fr] sm:grid-cols-[38%_1fr] items-center text-xs leading-none lg:grid-cols-[1fr_40%_1fr] sm:text-[0.9375rem]"
            >
              <Link
                to="/models/$id"
                params={{ id: cloth.models[row] }}
                className="text-right hover:text-chalk max-lg:sr-only"
              >
                {findModel(cloth.models[row])?.short}
              </Link>
              <span aria-hidden />
              <span
                className="flex items-center gap-2 whitespace-nowrap data-[right=true]:text-quiet"
                data-right={isRight}
              >
                <span
                  aria-hidden
                  className="h-2.5 w-2.5 shrink-0"
                  style={{ background: dyeOf(conditions[answer]) }}
                />
                {conditionName(conditions[answer])}
                {!isRight && <span className="sr-only">, wrong</span>}
              </span>
            </li>
          )
        })}
      </ul>
      <p className="mt-6 text-center text-[0.9375rem] sm:text-lg">
        <strong className="font-semibold">{conditionName(truth)}</strong> at {thread.load} hp.{' '}
        <span className="whitespace-nowrap">{right} of 19 are right.</span>
      </p>
      {waveFailed && (
        <p className="absolute top-1/3 left-1/2 w-40 -translate-x-1/2 bg-ground text-center text-sm">
          The waveform did not load.{' '}
          <button type="button" className="prose-link cursor-pointer" onClick={onRetry}>
            Try again
          </button>
        </p>
      )}
    </div>
  )
}
